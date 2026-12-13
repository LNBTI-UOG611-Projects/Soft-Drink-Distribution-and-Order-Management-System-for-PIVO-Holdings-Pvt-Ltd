<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminPermissionsController extends Controller
{
    private function authorizeAdmin(Request $request): void
    {
        abort_unless($request->user() && DB::table('user_roles')
            ->join('roles', 'roles.id', '=', 'user_roles.role_id')
            ->where('user_roles.user_id', $request->user()->id)
            ->where('roles.slug', 'system_admin')->exists(), 403,
            'System administrator permission required.');
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);
        return response()->json([
            'roles' => DB::table('roles')->orderBy('id')->get(['id', 'name', 'slug', 'description']),
            'permissions' => DB::table('permissions')->orderBy('id')->get(['id', 'name', 'slug', 'description']),
            'role_permissions' => DB::table('role_permissions')->orderBy('role_id')->get(['role_id', 'permission_id']),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $this->authorizeAdmin($request);
        $data = $request->validate([
            'permission_ids' => ['required', 'array'],
            'permission_ids.*' => ['integer', 'distinct', Rule::exists('permissions', 'id')],
        ]);
        $role = DB::table('roles')->where('id', $id)->first(['id', 'slug']);
        abort_unless($role, 404, 'Role not found.');

        // Keep the seeded system administrator role intact to prevent global lockout.
        abort_if($role->slug === 'system_admin', 403, 'System administrator permissions cannot be edited here.');

        DB::transaction(function () use ($id, $data, $request) {
            $before = DB::table('role_permissions')->where('role_id', $id)->pluck('permission_id')->all();
            DB::table('role_permissions')->where('role_id', $id)->delete();
            foreach ($data['permission_ids'] as $permissionId) {
                DB::table('role_permissions')->insert([
                    'role_id' => $id,
                    'permission_id' => $permissionId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
            DB::table('audit_logs')->insert([
                'user_id' => $request->user()->id,
                'action' => 'role_permissions_updated',
                'entity_type' => 'role',
                'entity_id' => $id,
                'old_values' => json_encode(['permission_ids' => $before]),
                'new_values' => json_encode(['permission_ids' => $data['permission_ids']]),
                'ip_address' => $request->ip(),
                'created_at' => now(),
            ]);
        });
        return response()->json(['message' => 'Role permissions updated.']);
    }
}
