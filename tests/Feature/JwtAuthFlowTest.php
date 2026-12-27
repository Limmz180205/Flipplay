<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Alur JWT yang sebenarnya (butuh paket tymon/jwt-auth): login -> token -> me -> logout.
 */
class JwtAuthFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_returns_a_token_that_works_as_bearer_token_until_logout(): void
    {
        $user = User::factory()->creator()->create(['email' => 'kreator@example.com']);

        $login = $this->postJson('/api/auth/login', [
            'email' => 'kreator@example.com',
            'password' => 'password',
        ])->assertOk()
            ->assertJsonPath('message', 'Login successfully')
            ->assertJsonPath('user.id', (int) $user->getKey())
            ->assertJsonPath('user.role', 'creator')
            ->assertJsonPath('token_type', 'bearer')
            ->assertJsonStructure(['token', 'expires_in']);

        $token = $login->json('token');

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'kreator@example.com');

        $this->withToken($token)->getJson('/api/me')->assertOk();

        $this->withToken($token)->postJson('/api/auth/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Successfully logged out');

        // Token sudah di-blacklist setelah logout.
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_login_with_wrong_password_is_rejected(): void
    {
        User::factory()->create(['email' => 'user@example.com']);

        $this->postJson('/api/auth/login', [
            'email' => 'user@example.com',
            'password' => 'salah-total',
        ])->assertUnauthorized()
            ->assertJsonPath('message', 'Invalid email or password');
    }

    public function test_garbage_token_is_rejected(): void
    {
        $this->withToken('bukan.token.jwt')->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_user_role_token_cannot_open_creator_studio(): void
    {
        User::factory()->create(['email' => 'user@example.com']);

        $userToken = $this->postJson('/api/login', ['email' => 'user@example.com', 'password' => 'password'])->json('token');

        $this->withToken($userToken)->getJson('/api/studio/media')->assertForbidden();
    }

    public function test_creator_role_token_can_open_creator_studio(): void
    {
        User::factory()->creator()->create(['email' => 'kreator@example.com']);

        $creatorToken = $this->postJson('/api/login', ['email' => 'kreator@example.com', 'password' => 'password'])->json('token');

        $this->withToken($creatorToken)->getJson('/api/studio/media')->assertOk();
    }
}
