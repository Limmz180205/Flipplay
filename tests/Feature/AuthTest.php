<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Registrasi dan proteksi endpoint (tanpa token => 401).
 */
class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_creates_a_user_with_default_role_and_hides_the_password(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Demo User',
            'email' => 'demo@example.com',
            'password' => 'password123',
        ])->assertCreated()
            ->assertJsonPath('message', 'User registered successfully')
            ->assertJsonPath('user.email', 'demo@example.com')
            ->assertJsonPath('user.role', 'user')
            ->assertJsonMissingPath('user.password');

        $user = User::where('email', 'demo@example.com')->firstOrFail();
        $this->assertNotSame('password123', $user->password);
    }

    public function test_register_can_choose_creator_role_but_not_an_unknown_one(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Kreator',
            'email' => 'kreator@example.com',
            'password' => 'password123',
            'role' => 'creator',
        ])->assertCreated()->assertJsonPath('user.role', 'creator');

        $this->postJson('/api/register', [
            'name' => 'Admin',
            'email' => 'admin@example.com',
            'password' => 'password123',
            'role' => 'admin',
        ])->assertUnprocessable()->assertJsonValidationErrors('role');
    }

    public function test_register_validates_input(): void
    {
        User::factory()->create(['email' => 'taken@example.com']);

        $this->postJson('/api/auth/register', [
            'name' => '',
            'email' => 'taken@example.com',
            'password' => 'short',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_login_validates_input(): void
    {
        $this->postJson('/api/auth/login', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_protected_endpoints_reject_requests_without_a_token_with_json_401(): void
    {
        // Sengaja tanpa header Accept: application/json -> tetap 401 JSON, bukan redirect.
        $this->get('/api/auth/me')->assertUnauthorized()->assertJsonPath('message', 'Unauthenticated.');
        $this->get('/api/me')->assertUnauthorized();
        $this->post('/api/auth/logout')->assertUnauthorized();
        $this->get('/api/studio/media')->assertUnauthorized();
        $this->post('/api/studio/media', [])->assertUnauthorized();
    }

    public function test_public_routes_do_not_need_a_token(): void
    {
        $this->getJson('/api/media')->assertOk();
    }
}
