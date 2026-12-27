<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    /** Profil + koleksi. Hanya boleh dilihat oleh pemilik akunnya sendiri. */
    public function show(Request $request, User $user): UserResource
    {
        abort_unless($user->is($request->user('api')), 403, 'Anda hanya dapat melihat profil Anda sendiri.');

        return new UserResource($user->load('media'));
    }
}
