<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Middleware otorisasi berbasis role.
 *
 * Pemakaian pada route: ->middleware('role:creator') atau ->middleware('role:creator,admin').
 * Harus dipasang SETELAH middleware autentikasi (auth:api).
 */
class EnsureUserHasRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user('api');

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (! in_array($user->role, $roles, true)) {
            return response()->json([
                'message' => 'Akses ditolak. Endpoint ini hanya untuk role: '.implode(', ', $roles).'.',
            ], 403);
        }

        return $next($request);
    }
}
