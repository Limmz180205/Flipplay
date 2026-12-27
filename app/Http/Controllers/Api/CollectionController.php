<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CollectionController extends Controller
{
    public function index(Request $request, User $user): AnonymousResourceCollection
    {
        $this->authorizeOwner($request, $user);

        return MediaResource::collection(
            $user->media()->orderBy('title')->get()
        );
    }

    public function store(Request $request, User $user, Media $media): JsonResponse|MediaResource
    {
        $this->authorizeOwner($request, $user);

        $result = $user->media()->syncWithoutDetaching([
            $media->getKey() => ['progress' => 0],
        ]);

        if ($result['attached'] === []) {
            return response()->json([
                'message' => 'Media sudah ada di koleksi pengguna.',
            ], 409);
        }

        $collectionItem = $user->media()
            ->whereKey($media->getKey())
            ->firstOrFail();

        return (new MediaResource($collectionItem))
            ->response()
            ->setStatusCode(201);
    }

    public function destroy(Request $request, User $user, Media $media): JsonResponse
    {
        $this->authorizeOwner($request, $user);

        if ($user->media()->detach($media->getKey()) === 0) {
            return response()->json([
                'message' => 'Media tidak ditemukan di koleksi pengguna.',
            ], 404);
        }

        return response()->json(null, 204);
    }

    /** Koleksi bersifat pribadi: hanya pemilik akun yang boleh melihat/mengubahnya. */
    private function authorizeOwner(Request $request, User $user): void
    {
        abort_unless($user->is($request->user('api')), 403, 'Anda hanya dapat mengelola koleksi Anda sendiri.');
    }
}
