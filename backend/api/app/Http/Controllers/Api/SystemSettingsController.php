<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SystemSettingsController extends Controller
{
    // Only System Administrators can manage settings.
    private function requireAdmin(Request $request): void
    {
        $user = $request->user();

        abort_unless($user, 401, 'Authentication required.');

        $isAdmin = DB::table('user_roles')
            ->join('roles', 'roles.id', '=', 'user_roles.role_id')
            ->where('user_roles.user_id', $user->id)
            ->where('roles.slug', 'system_admin')
            ->exists();

        abort_unless($isAdmin, 403, 'Administrator access required.');
    }

    // Validate values according to their declared type.
    private function normalizeValue(?string $value, string $type): ?string
    {
        if ($value === null) {
            return null;
        }

        if ($type === 'integer' &&
            filter_var($value, FILTER_VALIDATE_INT) === false) {
            throw ValidationException::withMessages([
                'value' => 'Value must be a valid integer.',
            ]);
        }

        if ($type === 'boolean') {
            $normalized = strtolower($value);

            if (!in_array($normalized, ['true', 'false', '1', '0'], true)) {
                throw ValidationException::withMessages([
                    'value' => 'Boolean value must be true or false.',
                ]);
            }

            return in_array($normalized, ['true', '1'], true)
                ? 'true'
                : 'false';
        }

        return $value;
    }

    // Record important changes.
    private function audit(
        Request $request,
        string $action,
        int $id,
        ?object $before,
        ?object $after
    ): void {
        DB::table('audit_logs')->insert([
            'user_id' => $request->user()->id,
            'action' => $action,
            'entity_type' => 'system_settings',
            'entity_id' => $id,
            'old_values' => $before ? json_encode($before) : null,
            'new_values' => $after ? json_encode($after) : null,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);
    }

    // READ - View all settings.
    public function index(Request $request): JsonResponse
    {
        $this->requireAdmin($request);

        $settings = DB::table('system_settings')
            ->orderBy('key')
            ->get();

        return response()->json(['data' => $settings]);
    }

    // CREATE - Add a new setting.
    public function store(Request $request): JsonResponse
    {
        $this->requireAdmin($request);

        $data = $request->validate([
            'key' => [
                'required',
                'string',
                'max:100',
                'regex:/^[a-z][a-z0-9_]*$/',
                Rule::unique('system_settings', 'key'),
            ],
            'value' => ['nullable', 'string', 'max:2000'],
            'type' => ['required', Rule::in(['string', 'integer', 'boolean'])],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        $data['value'] = $this->normalizeValue(
            $data['value'] ?? null,
            $data['type']
        );

        $setting = DB::transaction(function () use ($request, $data) {
            $id = DB::table('system_settings')->insertGetId([
                'key' => $data['key'],
                'value' => $data['value'],
                'type' => $data['type'],
                'description' => $data['description'] ?? null,
                'updated_by_user_id' => $request->user()->id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $setting = DB::table('system_settings')->find($id);

            $this->audit($request, 'setting_created', $id, null, $setting);

            return $setting;
        });

        return response()->json(['setting' => $setting], 201);
    }

    // UPDATE - Edit an existing setting.
    public function update(Request $request, int $id): JsonResponse
    {
        $this->requireAdmin($request);

        $before = DB::table('system_settings')->find($id);
        abort_unless($before, 404, 'Setting not found.');

        $data = $request->validate([
            'value' => ['present', 'nullable', 'string', 'max:2000'],
            'type' => ['required', Rule::in(['string', 'integer', 'boolean'])],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        $data['value'] = $this->normalizeValue(
            $data['value'],
            $data['type']
        );

        $setting = DB::transaction(function () use (
            $request,
            $id,
            $data,
            $before
        ) {
            DB::table('system_settings')->where('id', $id)->update([
                'value' => $data['value'],
                'type' => $data['type'],
                'description' => $data['description'] ?? null,
                'updated_by_user_id' => $request->user()->id,
                'updated_at' => now(),
            ]);

            $after = DB::table('system_settings')->find($id);

            $this->audit($request, 'setting_updated', $id, $before, $after);

            return $after;
        });

        return response()->json(['setting' => $setting]);
    }

    // DELETE - Remove a setting.
    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->requireAdmin($request);

        $before = DB::table('system_settings')->find($id);
        abort_unless($before, 404, 'Setting not found.');

        DB::transaction(function () use ($request, $id, $before) {
            DB::table('system_settings')->where('id', $id)->delete();

            $this->audit($request, 'setting_deleted', $id, $before, null);
        });

        return response()->json([
            'message' => 'Setting deleted successfully.',
        ]);
    }
}
