<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Media extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'type',
        'year',
        'score',
        'genres',
        'status',
        'total_units',
        'creator',
        'cover_path',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'year' => 'integer',
            'score' => 'float',
            'genres' => 'array',
            'total_units' => 'integer',
        ];
    }

    /** Creator pemilik konten (diisi saat dibuat lewat Creator Studio). */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
            ->withPivot('progress')
            ->withTimestamps();
    }
}
