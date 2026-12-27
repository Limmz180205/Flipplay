<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Katalog publik dan koleksi pengguna (fitur Modul 4, kini dengan proteksi Modul 5).
 */
class FlipPlayApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_is_public_and_can_be_searched_and_shown(): void
    {
        $media = Media::create($this->mediaPayload());

        $this->getJson('/api/media?search=Frieren')
            ->assertOk()
            ->assertJsonPath('data.0.id', $media->id);

        $this->getJson('/api/media?type=manga')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->getJson("/api/media/{$media->id}")
            ->assertOk()
            ->assertJsonPath('data.title', $media->title)
            ->assertJsonPath('data.users', []);

        $this->getJson('/api/media/999')
            ->assertNotFound()
            ->assertJsonPath('message', 'Resource tidak ditemukan.');
    }

    public function test_write_operations_are_not_exposed_on_the_public_catalog(): void
    {
        $media = Media::create($this->mediaPayload());

        $this->postJson('/api/media', $this->mediaPayload())->assertStatus(405);
        $this->deleteJson("/api/media/{$media->id}")->assertStatus(405);
    }

    public function test_users_can_manage_their_own_collection_without_duplicates(): void
    {
        $user = User::factory()->create();
        $media = Media::create($this->mediaPayload());

        $this->actingAs($user, 'api');

        $this->postJson("/api/users/{$user->id}/collection/{$media->id}")
            ->assertCreated()
            ->assertJsonPath('data.progress', 0);

        $this->postJson("/api/users/{$user->id}/collection/{$media->id}")
            ->assertStatus(409);

        $this->getJson("/api/users/{$user->id}/collection")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $media->id);

        $this->getJson("/api/media/{$media->id}")
            ->assertOk()
            ->assertJsonPath('data.users.0.id', $user->id);

        $this->getJson("/api/users/{$user->id}")
            ->assertOk()
            ->assertJsonPath('data.media.0.id', $media->id);

        $this->deleteJson("/api/users/{$user->id}/collection/{$media->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('media_user', [
            'media_id' => $media->id,
            'user_id' => $user->id,
        ]);
    }

    public function test_collection_requires_login_and_is_private_to_its_owner(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $media = Media::create($this->mediaPayload());

        $this->getJson("/api/users/{$owner->id}/collection")->assertUnauthorized();
        $this->postJson("/api/users/{$owner->id}/collection/{$media->id}")->assertUnauthorized();

        $this->actingAs($other, 'api');

        $this->getJson("/api/users/{$owner->id}/collection")->assertForbidden();
        $this->postJson("/api/users/{$owner->id}/collection/{$media->id}")->assertForbidden();
        $this->deleteJson("/api/users/{$owner->id}/collection/{$media->id}")->assertForbidden();
        $this->getJson("/api/users/{$owner->id}")->assertForbidden();
    }

    private function mediaPayload(): array
    {
        return [
            'title' => 'Frieren: Beyond Journey\'s End',
            'type' => 'anime',
            'year' => 2023,
            'score' => 9.1,
            'genres' => ['Adventure', 'Drama', 'Fantasy'],
            'status' => 'finished',
            'total_units' => 28,
            'creator' => 'Madhouse',
        ];
    }
}
