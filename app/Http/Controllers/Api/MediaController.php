<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Katalog publik: siapa pun boleh melihat daftar dan detail media tanpa login.
 * Operasi tulis (tambah/ubah/hapus) ada di Creator Studio (Api\Studio\MediaController).
 */
class MediaController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'search' => ['sometimes', 'string', 'max:255'],
            'type' => ['sometimes', 'in:anime,drama,manga,light_novel'],
            'status' => ['sometimes', 'in:finished,current,upcoming'],
        ]);

        $media = Media::query()
            ->when(
                isset($filters['search']),
                fn (Builder $query) => $query->where('title', 'like', '%'.$filters['search'].'%')
            )
            ->when(
                isset($filters['type']),
                fn (Builder $query) => $query->where('type', $filters['type'])
            )
            ->when(
                isset($filters['status']),
                fn (Builder $query) => $query->where('status', $filters['status'])
            )
            ->orderByDesc('score')
            ->paginate(15)
            ->withQueryString();

        return MediaResource::collection($media);
    }

    public function show(Media $media): MediaResource
    {
        return new MediaResource($media->load('users'));
    }
}
