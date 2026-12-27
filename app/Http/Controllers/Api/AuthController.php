<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Tymon\JWTAuth\JWTGuard;

class AuthController extends Controller
{
    /** POST /api/auth/register (juga tersedia di /api/register) */
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create([
            'name' => (string) $request->validated('name'),
            'email' => (string) $request->validated('email'),
            'password' => Hash::make((string) $request->validated('password')),
            'role' => $request->input('role', User::ROLE_USER),
        ]);

        return response()->json([
            'message' => 'User registered successfully',
            'user' => new UserResource($user),
        ], 201);
    }

    /** POST /api/auth/login (juga tersedia di /api/login) */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->only('email', 'password');

        $token = $this->guard()->attempt($credentials);

        if (! $token) {
            return response()->json([
                'message' => 'Invalid email or password',
            ], 401);
        }

        return response()->json([
            'message' => 'Login successfully',
            'user' => new UserResource($this->guard()->user()),
            'token' => $token,
            'token_type' => 'bearer',
            'expires_in' => $this->guard()->factory()->getTTL() * 60,
        ]);
    }

    /** GET /api/auth/me (juga tersedia di /api/me) */
    public function me(): JsonResponse
    {
        return response()->json([
            'user' => new UserResource($this->guard()->user()),
        ], 200);
    }

    /** POST /api/auth/logout (juga tersedia di /api/logout) */
    public function logout(): JsonResponse
    {
        $this->guard()->logout();

        return response()->json(['message' => 'Successfully logged out']);
    }

    private function guard(): JWTGuard
    {
        /** @var JWTGuard $guard */
        $guard = auth('api');

        return $guard;
    }
}
