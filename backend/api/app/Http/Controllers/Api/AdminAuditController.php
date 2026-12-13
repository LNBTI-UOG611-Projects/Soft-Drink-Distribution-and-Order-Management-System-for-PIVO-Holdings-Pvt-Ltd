<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminAuditController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user() && DB::table('user_roles')
            ->join('roles', 'roles.id', '=', 'user_roles.role_id')
            ->where('user_roles.user_id', $request->user()->id)
            ->where('roles.slug', 'system_admin')->exists(), 403);
        $data = $request->validate([
            'action' => ['sometimes', 'nullable', 'string', 'max:100'],
            'from' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'to' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
        ]);
        if (!empty($data['from']) && !empty($data['to']) && $data['to'] < $data['from']) {
            return response()->json(['message' => 'End date must be on or after start date.'], 422);
        }
        $query = DB::table('audit_logs as logs')
            ->leftJoin('users as actor', 'actor.id', '=', 'logs.user_id')
            ->select('logs.id', 'logs.action', 'logs.entity_type', 'logs.entity_id',
                'logs.created_at', 'actor.name as actor_name', 'logs.user_id');
        if (!empty($data['action'])) $query->where('logs.action', $data['action']);
        if (!empty($data['from'])) $query->whereDate('logs.created_at', '>=', $data['from']);
        if (!empty($data['to'])) $query->whereDate('logs.created_at', '<=', $data['to']);
        return response()->json(['data' => $query->orderByDesc('logs.id')->limit(100)->get()]);
    }
}
