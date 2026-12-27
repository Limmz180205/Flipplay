<?php

namespace App\Http\Controllers\Api\Studio;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;

/**
 * Creator Studio: CRUD konten khusus role "creator".
 *
 * Route dilindungi middleware auth:api + role:creator. Selain itu, setiap creator
 * hanya boleh mengelola konten miliknya sendiri (kolom created_by).
 */
class MediaController extends Controller
{
    private const DISK = 'public';

    public function index(Request $request): AnonymousResourceCollection
    {
        $media = Media::query()
            ->where('created_by', $request->user('api')->id)
            ->latest()
            ->paginate(15);

        return MediaResource::collection($media);
    }

    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = $request->safe()->except('cover');
        $data['created_by'] = $request->user('api')->id;

        if ($request->hasFile('cover')) {
            $data['cover_path'] = $request->file('cover')->store('covers', 'public');
        }

        $media = Media::create($data);

        return (new MediaResource($media))->response()->setStatusCode(201);
    }

    public function show(Request $request, Media $media): MediaResource
    {
        $this->authorizeOwner($request, $media);

        return new MediaResource($media);
    }

    public function update(UpdateMediaRequest $request, Media $media): MediaResource
    {
        $this->authorizeOwner($request, $media);

        $data = $request->safe()->except('cover');

        if ($request->hasFile('cover')) {
            $this->deleteCover($media);
            $data['cover_path'] = $request->file('cover')->store('covers', self::DISK);
        }

        $media->update($data);

        return new MediaResource($media->refresh());
    }

    public function destroy(Request $request, Media $media): Response
    {
        $this->authorizeOwner($request, $media);

        $this->deleteCover($media);
        $media->delete();

        return response()->noContent();
    }

    private function authorizeOwner(Request $request, Media $media): void
    {
        abort_unless(
            $media->created_by === $request->user('api')->id,
            403,
            'Anda bukan pemilik konten ini.'
        );
    }

    private function deleteCover(Media $media): void
    {
        if ($media->cover_path) {
            Storage::disk(self::DISK)->delete($media->cover_path);
        }
    }
}
