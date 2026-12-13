<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

/**
 * Admin CRUD for existing users/user_roles/roles schema.
 * Must be mounted behind auth:sanctum; also enforces admin role on every method.
 * Verify exact role slug against Nethmini's role seeder before enabling.
 */
class AdminUserController extends Controller
{
    private function requireAdmin(Request $request): void
    {
        $allowedSlugs = ['system_admin', 'system_administrator'];
        $authorized = DB::table('user_roles')
            ->join('roles', 'roles.id', '=', 'user_roles.role_id')
            ->where('user_roles.user_id', $request->user()->id)
            ->whereIn('roles.slug', $allowedSlugs)
            ->exists();
        abort_unless($authorized, 403, 'Administrator permission required.');
    }

    private function logAction(Request $request, string $action, int $id, ?array $before, ?array $after): void
    {
        // Never log user passwords, hashes, or authentication secrets.
        DB::table('audit_logs')->insert([
            'user_id' => $request->user()->id,
            'action' => $action,
            'entity_type' => 'user',
            'entity_id' => $id,
            'old_values' => $before === null ? null : json_encode($before),
            'new_values' => $after === null ? null : json_encode($after),
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);
    }

    private function formatUser(object $user): array
    {
        $roles = DB::table('user_roles')
            ->join('roles', 'roles.id', '=', 'user_roles.role_id')
            ->where('user_roles.user_id', $user->id)
            ->orderBy('roles.id')
            ->get(['roles.id', 'roles.slug'])
            ->map(fn ($r) => ['id' => $r->id, 'slug' => $r->slug])
            ->all();

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'status' => $user->status,
            'roles' => $roles,
        ];
    }

    public function roles(Request $request): JsonResponse
    {
        $this->requireAdmin($request);
        return response()->json(['roles' => DB::table('roles')->orderBy('id')->get(['id', 'slug'])]);
    }

    public function index(Request $request): JsonResponse
    {
        $this->requireAdmin($request);
        // Starter scope: first 100 users. Add pagination before scaling beyond that.
        $users = DB::table('users')->orderBy('id')->limit(100)
            ->get(['id', 'name', 'email', 'status'])
            ->map(fn ($u) => $this->formatUser($u));
        return response()->json(['data' => $users]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->requireAdmin($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')],
            'password' => ['required', 'string', 'min:8'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'role_ids' => ['required', 'array', 'min:1'],
            'role_ids.*' => ['integer', 'distinct', Rule::exists('roles', 'id')],
        ]);
        $id = DB::transaction(function () use ($data, $request) {
            $id = DB::table('users')->insertGetId([
                'name' => $data['name'], 'email' => $data['email'],
                'password' => Hash::make($data['password']), 'status' => $data['status'],
                'created_at' => now(), 'updated_at' => now(),
            ]);
            foreach ($data['role_ids'] as $rid) {
                DB::table('user_roles')->insert(['user_id' => $id, 'role_id' => $rid]);
            }
            $this->logAction($request, 'user_created', (int) $id, null, [
                'name' => $data['name'], 'email' => $data['email'],
                'status' => $data['status'], 'role_ids' => $data['role_ids'],
            ]);
            return $id;
        });
        return response()->json(['user' => $this->formatUser(DB::table('users')->find($id))], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $this->requireAdmin($request);
        abort_unless(DB::table('users')->where('id', $id)->exists(), 404);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($id)],
            'password' => ['sometimes', 'nullable', 'string', 'min:8'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'role_ids' => ['required', 'array', 'min:1'],
            'role_ids.*' => ['integer', 'distinct', Rule::exists('roles', 'id')],
        ]);
        if ((int) $request->user()->id === $id && $data['status'] !== 'active') {
            return response()->json(['message' => 'You cannot deactivate your own account.'], 422);
        }
        // Prevent accidentally removing the current admin's own administrator role.
        if ((int) $request->user()->id === $id) {
            $adminRoleIds = DB::table('roles')->whereIn('slug', ['system_admin', 'system_administrator'])->pluck('id')->all();
            if (count(array_intersect($adminRoleIds, $data['role_ids'])) === 0) {
                return response()->json(['message' => 'You cannot remove your own administrator role.'], 422);
            }
        }
        DB::transaction(function () use ($data, $id, $request) {
            $before = DB::table('users')->where('id', $id)->first(['name', 'email', 'status']);
            $beforeRoles = DB::table('user_roles')->where('user_id', $id)->pluck('role_id')->all();
            $update = [
                'name' => $data['name'], 'email' => $data['email'],
                'status' => $data['status'], 'updated_at' => now(),
            ];
            if (!empty($data['password'])) $update['password'] = Hash::make($data['password']);
            DB::table('users')->where('id', $id)->update($update);
            DB::table('user_roles')->where('user_id', $id)->delete();
            foreach ($data['role_ids'] as $rid) {
                DB::table('user_roles')->insert(['user_id' => $id, 'role_id' => $rid]);
            }
            $this->logAction($request, 'user_updated', $id, [
                'name' => $before->name, 'email' => $before->email,
                'status' => $before->status, 'role_ids' => $beforeRoles,
            ], [
                'name' => $data['name'], 'email' => $data['email'],
                'status' => $data['status'], 'role_ids' => $data['role_ids'],
            ]);
        });
        return response()->json(['user' => $this->formatUser(DB::table('users')->find($id))]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->requireAdmin($request);
        if ((int) $request->user()->id === $id) {
            return response()->json(['message' => 'You cannot delete your own account.'], 422);
        }
        abort_unless(DB::table('users')->where('id', $id)->exists(), 404);
        try {
            DB::transaction(function () use ($id, $request) {
                $before = DB::table('users')->where('id', $id)->first(['name', 'email', 'status']);
                DB::table('user_roles')->where('user_id', $id)->delete();
                // Foreign-key restrictions on orders, audit logs, payments etc. must stay enabled.
                DB::table('users')->where('id', $id)->delete();
                $this->logAction($request, 'user_deleted', $id, [
                    'name' => $before->name, 'email' => $before->email,
                    'status' => $before->status,
                ], null);
            });
        } catch (QueryException $e) {
            return response()->json([
                'message' => 'Cannot delete a referenced user. Deactivate this user instead.',
            ], 409);
        }
        return response()->json(['message' => 'User deleted.']);
    }
}
