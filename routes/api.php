<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CollectionController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\Studio\MediaController as StudioMediaController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| PUBLIC ROUTES — bisa diakses tanpa login
|--------------------------------------------------------------------------
*/
Route::get('media', [MediaController::class, 'index']);
Route::get('media/{media}', [MediaController::class, 'show']);

// Autentikasi tersedia di /api/auth/* (sesuai modul) dan alias /api/* (sesuai ketentuan demo).
foreach (['auth', ''] as $prefix) {
    Route::prefix($prefix)->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login', [AuthController::class, 'login']);

        // PROTECTED: butuh header Authorization: Bearer <token>
        Route::middleware('auth:api')->group(function () {
            Route::post('logout', [AuthController::class, 'logout']);
            Route::get('me', [AuthController::class, 'me']);
        });
    });
}

/*
|--------------------------------------------------------------------------
| PROTECTED ROUTES — wajib login (middleware auth:api), semua role
|--------------------------------------------------------------------------
*/
Route::middleware('auth:api')->group(function () {
    Route::get('users/{user}', [UserController::class, 'show']);
    Route::get('users/{user}/collection', [CollectionController::class, 'index']);
    Route::post('users/{user}/collection/{media}', [CollectionController::class, 'store']);
    Route::delete('users/{user}/collection/{media}', [CollectionController::class, 'destroy']);
});

/*
|--------------------------------------------------------------------------
| CREATOR STUDIO — wajib login + role "creator" (middleware auth:api + role:creator)
|--------------------------------------------------------------------------
*/
Route::middleware(['auth:api', 'role:creator'])
    ->prefix('studio')
    ->name('studio.')
    ->group(function () {
        Route::apiResource('media', StudioMediaController::class)
            ->parameters(['media' => 'media']);
    });
