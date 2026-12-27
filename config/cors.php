<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    // Path yang dikenai aturan CORS: API dan file cover yang diunggah (storage/*).
    'paths' => ['api/*', 'storage/*'],

    'allowed_methods' => ['*'],

    // Origin frontend yang diizinkan (pisahkan dengan koma di .env -> CORS_ALLOWED_ORIGINS).
    // Contoh: React/Vite di http://localhost:5173 memanggil API Laravel di http://localhost:8000.
    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', env('CORS_ALLOWED_ORIGINS', 'http://127.0.0.1:5500,http://localhost:5500,http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000'))
    ))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 600,

    'supports_credentials' => false,

];
