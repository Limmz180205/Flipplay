<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Creator Studio: hanya role "creator", dan hanya untuk konten miliknya.
 */
class CreatorStudioTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_role_is_forbidden_from_every_studio_endpoint(): void
    {
        $user = User::factory()->create();
        $media = Media::create($this->mediaPayload());

        $this->actingAs($user, 'api');

        $this->getJson('/api/studio/media')->assertForbidden();
        $this->postJson('/api/studio/media', $this->mediaPayload())->assertForbidden();
        $this->getJson("/api/studio/media/{$media->id}")->assertForbidden();
        $this->patchJson("/api/studio/media/{$media->id}", ['score' => 5])->assertForbidden();
        $this->deleteJson("/api/studio/media/{$media->id}")->assertForbidden();

        $this->assertDatabaseHas('media', ['id' => $media->id]);
    }

    public function test_creator_can_crud_their_own_content(): void
    {
        $creator = User::factory()->creator()->create();
        $this->actingAs($creator, 'api');

        $id = $this->postJson('/api/studio/media', $this->mediaPayload())
            ->assertCreated()
            ->assertJsonPath('data.title', 'Frieren: Beyond Journey\'s End')
            ->assertJsonPath('data.created_by', $creator->id)
            ->json('data.id');

        $this->getJson('/api/studio/media')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $id);

        $this->getJson("/api/studio/media/{$id}")->assertOk();

        $this->patchJson("/api/studio/media/{$id}", ['score' => 9.5])
            ->assertOk()
            ->assertJsonPath('data.score', 9.5);

        $this->patchJson("/api/studio/media/{$id}", ['title' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('title');

        // Konten dari Creator Studio langsung tampil di katalog publik.
        $this->getJson('/api/media?search=Frieren')->assertOk()->assertJsonPath('data.0.id', $id);

        $this->deleteJson("/api/studio/media/{$id}")->assertNoContent();
        $this->assertDatabaseMissing('media', ['id' => $id]);
    }

    public function test_media_title_is_required_and_unique_for_its_type(): void
    {
        $this->actingAs(User::factory()->creator()->create(), 'api');

        $this->postJson('/api/studio/media', array_merge($this->mediaPayload(), ['title' => '']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('title');

        Media::create($this->mediaPayload());

        $this->postJson('/api/studio/media', $this->mediaPayload())
            ->assertUnprocessable()
            ->assertJsonValidationErrors('title');
    }

    public function test_creator_cannot_touch_content_owned_by_someone_else(): void
    {
        $owner = User::factory()->creator()->create();
        $intruder = User::factory()->creator()->create();
        $media = Media::create($this->mediaPayload() + ['created_by' => $owner->id]);

        $this->actingAs($intruder, 'api');

        $this->getJson('/api/studio/media')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("/api/studio/media/{$media->id}")->assertForbidden();
        $this->patchJson("/api/studio/media/{$media->id}", ['score' => 1])->assertForbidden();
        $this->deleteJson("/api/studio/media/{$media->id}")->assertForbidden();

        $this->assertDatabaseHas('media', ['id' => $media->id, 'score' => 9.1]);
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
