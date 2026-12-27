<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Akun demo (password semuanya: password123):
     *  - creator@flipplay.test  -> role creator (boleh pakai Creator Studio)
     *  - user@flipplay.test     -> role user    (ditolak 403 di Creator Studio)
     */
    public function run(): void
    {
        $creator = User::firstOrCreate(
            ['email' => 'creator@flipplay.test'],
            ['name' => 'Demo Creator', 'password' => 'password123', 'role' => User::ROLE_CREATOR],
        );

        User::firstOrCreate(
            ['email' => 'user@flipplay.test'],
            ['name' => 'Demo User', 'password' => 'password123', 'role' => User::ROLE_USER],
        );

        $samples = [
            ['Frieren: Beyond Journey\'s End', 'anime', 2023, 9.1, ['Adventure', 'Drama', 'Fantasy'], 'finished', 28, 'Madhouse'],
            ['Vinland Saga', 'manga', 2005, 9.0, ['Action', 'Historical'], 'current', 220, 'Makoto Yukimura'],
            ['Crash Landing on You', 'drama', 2019, 8.7, ['Romance', 'Comedy'], 'finished', 16, 'South Korea'],
        ];

        foreach ($samples as [$title, $type, $year, $score, $genres, $status, $units, $creatorName]) {
            Media::firstOrCreate(
                ['title' => $title, 'type' => $type],
                [
                    'year' => $year,
                    'score' => $score,
                    'genres' => $genres,
                    'status' => $status,
                    'total_units' => $units,
                    'creator' => $creatorName,
                    'created_by' => $creator->id,
                ],
            );
        }
    }
}
