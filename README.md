# FlipPlay — Modul 5 & Modul 6 (REST API + Frontend Integration)

FlipPlay adalah aplikasi katalog anime, drama, manga, dan light novel berbasis Laravel 12 REST API (Modul 4 & 5) yang terintegrasi dengan frontend HTML, CSS, dan JavaScript murni (Modul 6).

Kode simulasi terminal Modul 3 tetap tersedia dan dapat dijalankan terpisah dengan `php index.php`.

## Teknologi

- **Backend**: PHP 8.2+, Laravel 12, MySQL / SQLite, `tymon/jwt-auth` (JWT)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript (`fetch`, `FormData`, `localStorage`)
- **Pengujian & Dokumentasi**: PHPUnit, Postman Collection

## Struktur Folder

```text
flipplay/
├── app/                   # Controller, Middleware, Request, Resource, Model Laravel
├── config/                # Konfigurasi cors.php, auth.php, jwt.php, dll.
├── database/              # Migrations dan DatabaseSeeder
├── frontend/              # Aplikasi frontend JavaScript murni (Modul 6)
│   ├── config.js          # Base URL API terpusat
│   ├── .env.example       # Contoh env variable frontend (VITE_API_BASE_URL)
│   ├── css/style.css      # Stylesheet utama
│   ├── js/
│   │   ├── api.js         # Wrapper apiFetch(), session expiry (401), logout, navbar guard
│   │   ├── auth.js        # Handler login & register
│   │   ├── home.js        # Katalog publik, filter, pagination, detail & koleksi saya
│   │   └── studio.js      # Route guard & CRUD Creator Studio + upload FormData
│   ├── index.html         # Halaman utama katalog FlipPlay
│   ├── login.html         # Halaman login
│   ├── register.html      # Halaman register
│   └── studio.html        # Halaman Creator Studio (khusus role creator)
├── postman/
│   └── FlipPlay-Modul5.postman_collection.json
├── routes/api.php         # Definisi seluruh endpoint REST API
├── storage/app/public/    # Lokasi penyimpanan file cover yang diunggah
├── .env.example           # Template konfigurasi environment backend
└── README.md
```

## Akun Demo

Hasil dari `php artisan migrate --seed` (semua menggunakan password **`password123`**):

| Email | Password | Role | Akses |
| --- | --- | --- | --- |
| `user@flipplay.test` | `password123` | `user` | Katalog publik & Koleksi Saya (ditolak `403` di Creator Studio) |
| `creator@flipplay.test` | `password123` | `creator` | Semua fitur user + CRUD & upload cover di Creator Studio |

## Instalasi & Menjalankan Backend

Kebutuhan: PHP 8.2+, Composer, ekstensi PDO (`pdo_mysql` / `pdo_sqlite`) dan GD.

```powershell
composer install
Copy-Item .env.example .env              # lewati jika .env sudah ada
php artisan key:generate
php artisan jwt:secret                   # mengisi JWT_SECRET di .env
php artisan migrate --seed
php artisan storage:link
php artisan config:clear
php artisan serve
```

> Jika memakai SQLite dan file belum ada, jalankan `New-Item -ItemType File -Path database\database.sqlite -Force` sebelum `migrate --seed`.

Backend berjalan di `http://127.0.0.1:8000` dengan prefix endpoint `/api`.

## Menjalankan Frontend

Base URL API disimpan secara terpusat di [frontend/config.js](frontend/config.js):

```js
const API_BASE_URL = (
    window.FLIPPLAY_ENV?.API_BASE_URL ||
    'http://127.0.0.1:8000/api'
).replace(/\/+$/, '');
```

Jalankan folder `frontend/` menggunakan salah satu cara berikut:

- **PHP built-in server**:
  ```powershell
  php -S 127.0.0.1:5500 -t frontend
  ```
- **VS Code Live Server**: klik kanan `frontend/index.html` → **Open with Live Server** (`http://127.0.0.1:5500`).

Buka `http://127.0.0.1:5500/index.html` di browser.

## Konfigurasi CORS

`config/cors.php` berlaku untuk `api/*` dan `storage/*`. Origin yang diizinkan diatur lewat `.env`:

```env
CORS_ALLOWED_ORIGINS=http://127.0.0.1:5500,http://localhost:5500,http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173
```

Setelah mengubah `.env`, jalankan:

```powershell
php artisan config:clear
```

## Dokumentasi Endpoint API

| Method | Endpoint | Auth | Role | Deskripsi |
| --- | --- | --- | --- | --- |
| `GET` | `/api/media` | Tidak | Public | Menampilkan katalog media (pagination + filter `?search=&type=&status=&page=`) |
| `GET` | `/api/media/{id}` | Tidak | Public | Menampilkan detail satu media beserta `cover_url` |
| `POST` | `/api/auth/register` (alias `/api/register`) | Tidak | Public | Registrasi akun baru (`name`, `email`, `password`, opsional `role`: `user`/`creator`) |
| `POST` | `/api/auth/login` (alias `/api/login`) | Tidak | Public | Login dan mengembalikan JWT `token` serta data `user` |
| `GET` | `/api/auth/me` (alias `/api/me`) | Ya (Bearer) | Semua (`user`, `creator`) | Menampilkan profil pengguna yang sedang login |
| `POST` | `/api/auth/logout` (alias `/api/logout`) | Ya (Bearer) | Semua (`user`, `creator`) | Mengakhiri sesi dan memasukkan token ke blacklist |
| `GET` | `/api/users/{id}` | Ya (Bearer) | Pemilik akun | Menampilkan profil dan koleksi milik sendiri (`403` jika milik orang lain) |
| `GET` | `/api/users/{id}/collection` | Ya (Bearer) | Pemilik akun | Melihat daftar koleksi pribadi |
| `POST` | `/api/users/{id}/collection/{mediaId}` | Ya (Bearer) | Pemilik akun | Menambahkan media ke koleksi (`409` jika duplikat) |
| `DELETE` | `/api/users/{id}/collection/{mediaId}` | Ya (Bearer) | Pemilik akun | Menghapus media dari koleksi pribadi |
| `GET` | `/api/studio/media` | Ya (Bearer) | `creator` | Menampilkan daftar konten milik creator yang sedang login |
| `POST` | `/api/studio/media` | Ya (Bearer) | `creator` | Menambah konten baru (mendukung upload `cover` lewat `FormData`) |
| `GET` | `/api/studio/media/{id}` | Ya (Bearer) | `creator` (pemilik) | Detail satu konten milik sendiri (`403` jika bukan pemilik) |
| `PATCH` / `POST` + `_method=PATCH` | `/api/studio/media/{id}` | Ya (Bearer) | `creator` (pemilik) | Mengubah konten dan/atau mengganti `cover` |
| `DELETE` | `/api/studio/media/{id}` | Ya (Bearer) | `creator` (pemilik) | Menghapus konten beserta file cover-nya |

Catatan:
- Validasi gagal mengembalikan HTTP **`422`** dengan detail error per field di properti `errors`.
- Tanpa token / token tidak valid / token setelah logout mengembalikan HTTP **`401`**.
- Role tidak sesuai atau bukan pemilik konten mengembalikan HTTP **`403`**.
- Resource tidak ditemukan mengembalikan HTTP **`404`**.

## Upload File (Cover)

- Field: `cover` (`multipart/form-data` via `FormData`).
- Format yang diizinkan: `jpg`, `jpeg`, `png`, `webp` (maks. **2 MB**).
- File disimpan di `storage/app/public/covers` dan diakses publik melalui `cover_url` dari response API (`http://127.0.0.1:8000/storage/covers/...`).
- Untuk update file pada Laravel, frontend mengirim `POST /api/studio/media/{id}` dengan `_method=PATCH` (method spoofing).
- Mengganti cover menghapus file lama; menghapus konten ikut menghapus file cover.

## Pengujian

### 1. Alur Demo Modul 6 (Browser)

1. Buka `register.html`, daftarkan akun baru dengan role `user`, lalu login di `login.html`.
2. Pastikan `token` dan `userRole` tersimpan di DevTools → Application → Local Storage, dan katalog tampil di `index.html`.
3. Pastikan menu **Creator Studio** tidak ditampilkan untuk role `user`.
4. Buka URL `studio.html` secara langsung → pengguna otomatis dialihkan ke `login.html` dengan pesan akses ditolak.
5. Login menggunakan `creator@flipplay.test` / `password123`.
6. Pastikan menu **Creator Studio** tampil, lalu buka `studio.html`.
7. Submit form dengan data kosong / tidak valid → error validasi `422` tampil per field.
8. Tambah konten baru lengkap dengan file cover (`FormData`) → langsung tampil di `index.html`, dan link `cover_url` bisa dibuka langsung di tab baru.
9. Edit atau hapus salah satu konten melalui antarmuka Creator Studio.
10. Hapus `token` di DevTools → Local Storage, lalu klik aksi protected (mis. **Cek Sesi**, **+ Koleksi**, atau simpan/hapus di Studio) → dikembalikan ke `login.html` dengan pesan **"Sesi berakhir, silakan login kembali."**.
11. Login kembali, lalu klik **Logout**.
12. Coba akses aksi protected (atau kirim request dengan token lama lewat Postman) → request ditolak dengan **`401`**.

### 2. Postman Collection

Impor `postman/FlipPlay-Modul5.postman_collection.json`, pastikan `php artisan serve` berjalan, lalu jalankan folder 1–6 berurutan.

### 3. Automated Test (PHPUnit)

```powershell
php artisan test
```
#   F l i p p l a y  
 