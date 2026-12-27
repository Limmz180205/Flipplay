<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Upload cover: validasi tipe & ukuran, penyimpanan di disk public, dan URL publik.
 */
class MediaUploadTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
        $this->actingAs(User::factory()->creator()->create(), 'api');
    }

    public function test_creator_can_upload_a_cover_and_it_is_stored_with_a_public_url(): void
    {
        $response = $this->post('/api/studio/media', $this->payload([
            'cover' => UploadedFile::fake()->image('cover.jpg', 600, 400)->size(500),
        ]), ['Accept' => 'application/json'])->assertCreated();

        $path = $response->json('data.cover_path');

        $this->assertStringStartsWith('covers/', $path);
        Storage::disk('public')->assertExists($path);
        $this->assertSame(url('storage/'.$path), $response->json('data.cover_url'));
        $this->assertDatabaseHas('media', ['cover_path' => $path]);
    }

    public function test_cover_is_optional(): void
    {
        $this->post('/api/studio/media', $this->payload(), ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.cover_path', null)
            ->assertJsonPath('data.cover_url', null);
    }

    public function test_cover_must_be_an_image_of_an_allowed_type(): void
    {
        $this->post('/api/studio/media', $this->payload([
            'cover' => UploadedFile::fake()->create('dokumen.pdf', 100, 'application/pdf'),
        ]), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('cover');

        $this->post('/api/studio/media', $this->payload([
            'cover' => UploadedFile::fake()->image('animasi.gif', 100, 100),
        ]), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('cover');

        $this->assertDatabaseCount('media', 0);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_cover_larger_than_2_mb_is_rejected(): void
    {
        $this->post('/api/studio/media', $this->payload([
            'cover' => UploadedFile::fake()->image('besar.jpg', 800, 800)->size(3000),
        ]), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('cover');

        $this->assertDatabaseCount('media', 0);
    }

    public function test_replacing_a_cover_removes_the_old_file_and_deleting_media_removes_the_file(): void
    {
        $id = $this->post('/api/studio/media', $this->payload([
            'cover' => UploadedFile::fake()->image('lama.jpg'),
        ]), ['Accept' => 'application/json'])->assertCreated()->json('data.id');

        $oldPath = Media::findOrFail($id)->cover_path;

        // PATCH dengan multipart di-spoof lewat POST + _method=PATCH (cara standar di Postman).
        $this->post("/api/studio/media/{$id}", [
            '_method' => 'PATCH',
            'cover' => UploadedFile::fake()->image('baru.png'),
        ], ['Accept' => 'application/json'])->assertOk();

        $newPath = Media::findOrFail($id)->cover_path;

        $this->assertNotSame($oldPath, $newPath);
        Storage::disk('public')->assertMissing($oldPath);
        Storage::disk('public')->assertExists($newPath);

        $this->deleteJson("/api/studio/media/{$id}")->assertNoContent();
        Storage::disk('public')->assertMissing($newPath);
    }

    public function test_update_validates_cover_too(): void
    {
        $id = Media::create($this->payload(['created_by' => auth('api')->id()]))->id;

        $this->post("/api/studio/media/{$id}", [
            '_method' => 'PATCH',
            'cover' => UploadedFile::fake()->create('virus.exe', 10, 'application/x-msdownload'),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('cover');
    }

    private function payload(array $extra = []): array
    {
        return array_merge([
            'title' => 'Frieren',
            'type' => 'anime',
            'year' => 2023,
            'score' => 9.1,
            'genres' => ['Adventure', 'Fantasy'],
            'status' => 'finished',
            'total_units' => 28,
            'creator' => 'Madhouse',
        ], $extra);
    }
}
