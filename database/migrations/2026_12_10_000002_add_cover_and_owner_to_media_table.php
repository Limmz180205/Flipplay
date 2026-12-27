<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('media', function (Blueprint $table) {
            // Path file cover pada disk "public", contoh: covers/abc123.jpg
            $table->string('cover_path')->nullable()->after('creator');
            // Pemilik konten (creator yang membuatnya di Creator Studio).
            $table->foreignId('created_by')->nullable()->after('cover_path')
                ->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('media', function (Blueprint $table) {
            $table->dropConstrainedForeignId('created_by');
            $table->dropColumn('cover_path');
        });
    }
};
