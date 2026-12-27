/**
 * Konfigurasi terpusat base URL API FlipPlay.
 *
 * Ubah satu variabel ini saat berpindah environment (local / staging / production).
 * Jika frontend dijalankan dengan build tool (mis. Vite), nilai dapat disuplai
 * lewat environment variable VITE_API_BASE_URL (lihat frontend/.env.example).
 */
const API_BASE_URL = (
    window.FLIPPLAY_ENV?.API_BASE_URL ||
    'http://127.0.0.1:8000/api'
).replace(/\/+$/, '');
