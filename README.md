# FlipPlay — Modul 5 & 6 (REST API + Frontend Integration)

FlipPlay adalah aplikasi katalog **anime, drama, manga, dan light novel** berbasis Laravel 12 REST API (Modul 4 & 5) yang terintegrasi dengan frontend HTML, CSS, dan JavaScript murni (Modul 6).

> Kode simulasi terminal Modul 3 tetap tersedia dan dapat dijalankan terpisah dengan `php index.php`.

## Daftar Isi

- [Teknologi](#teknologi)
- [Struktur Folder](#struktur-folder)
- [Instalasi Backend](#instalasi-backend)
- [Menjalankan Frontend](#menjalankan-frontend)
- [Konfigurasi CORS](#konfigurasi-cors)
- [Akun Demo](#akun-demo)
- [Dokumentasi API](#dokumentasi-api)
- [Upload Cover](#upload-cover)
- [Pengujian](#pengujian)

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Backend | PHP 8.2+, Laravel 12, MySQL / SQLite, `tymon/jwt-auth` (JWT) |
| Frontend | HTML5, CSS3, Vanilla JavaScript (`fetch`, `FormData`, `localStorage`) |
| Pengujian & Dokumentasi | PHPUnit, Postman Collection |

## Struktur Folder

```text
flipplay/
├── app/                   # Controller, Middleware, Request, Resource, Model
├── config/                # cors.php, auth.php, jwt.php, dll.
├── database/              # Migrations dan DatabaseSeeder
├── frontend/              # Frontend JavaScript murni (Modul 6)
│   ├── config.js          # Base URL API terpusat
│   ├── .env.example       # Contoh env variable frontend (VITE_API_BASE_URL)
│   ├── css/style.css      # Stylesheet utama
│   ├── js/
│   │   ├── api.js         # Wrapper apiFetch(), session expiry (401), logout, navbar guard
│   │   ├── auth.js        # Handler login & register
│   │   ├── home.js        # Katalog publik, filter, pagination, detail & koleksi saya
│   │   └── studio.js      # Route guard, CRUD Creator Studio, upload FormData
│   ├── index.html         # Halaman utama katalog
│   ├── login.html         # Halaman login
│   ├── register.html      # Halaman register
│   └── studio.html        # Creator Studio (khusus role creator)
├── postman/
│   └── FlipPlay-Modul5.postman_collection.json
├── routes/api.php         # Definisi seluruh endpoint REST API
├── storage/app/public/    # Penyimpanan file cover yang diunggah
├── .env.example           # Template environment backend
└── README.md
```

## Instalasi Backend

**Kebutuhan:** PHP 8.2+, Composer, ekstensi PDO (`pdo_mysql` / `pdo_sqlite`), dan GD.

```powershell
composer install
Copy-Item .env.example .env   # lewati jika .env sudah ada
php artisan key:generate
php artisan jwt:secret        # mengisi JWT_SECRET di .env
php artisan migrate --seed
php artisan storage:link
php artisan config:clear
php artisan serve
```

> **Pengguna SQLite:** jika file database belum ada, jalankan perintah berikut sebelum `migrate --seed`:
>
> ```powershell
> New-Item -ItemType File -Path database\database.sqlite -Force
> ```

Backend berjalan di `http://127.0.0.1:8000` dengan prefix endpoint `/api`.

## Menjalankan Frontend

Base URL API disimpan terpusat di [`frontend/config.js`](frontend/config.js):

```js
const API_BASE_URL = (
    window.FLIPPLAY_ENV?.API_BASE_URL ||
    'http://127.0.0.1:8000/api'
).replace(/\/+$/, '');
```

Jalankan folder `frontend/` dengan salah satu cara berikut:

- **PHP built-in server**

  ```powershell
  php -S 127.0.0.1:5500 -t frontend
  ```

- **VS Code Live Server:** klik kanan `frontend/index.html` → **Open with Live Server**

Lalu buka `http://127.0.0.1:5500/index.html` di browser.

## Konfigurasi CORS

`config/cors.php` berlaku untuk `api/*` dan `storage/*`. Origin yang diizinkan diatur lewat `.env`:

```env
CORS_ALLOWED_ORIGINS=http://127.0.0.1:5500,http://localhost:5500,http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173
```

Setelah mengubah `.env`, jalankan:

```powershell
php artisan config:clear
```

## Akun Demo

Dibuat oleh `php artisan migrate --seed`. Semua akun memakai password **`password123`**.

| Email | Role | Akses |
| --- | --- | --- |
| `user@flipplay.test` | `user` | Katalog publik & Koleksi Saya (Creator Studio ditolak `403`) |
| `creator@flipplay.test` | `creator` | Semua fitur user + CRUD & upload cover di Creator Studio |

## Dokumentasi API

Endpoint yang butuh autentikasi menggunakan **Bearer token**.

### Publik

| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/api/media` | Katalog media (pagination + filter `?search=&type=&status=&page=`) |
| `GET` | `/api/media/{id}` | Detail satu media beserta `cover_url` |
| `POST` | `/api/auth/register`<br>alias `/api/register` | Registrasi (`name`, `email`, `password`, opsional `role`: `user`/`creator`) |
| `POST` | `/api/auth/login`<br>alias `/api/login` | Login, mengembalikan JWT `token` dan data `user` |

### Sesi (role `user` dan `creator`)

| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/api/auth/me`<br>alias `/api/me` | Profil pengguna yang sedang login |
| `POST` | `/api/auth/logout`<br>alias `/api/logout` | Mengakhiri sesi dan mem-blacklist token |

### Profil & Koleksi (hanya pemilik akun)

| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/api/users/{id}` | Profil dan koleksi sendiri (`403` jika milik orang lain) |
| `GET` | `/api/users/{id}/collection` | Daftar koleksi pribadi |
| `POST` | `/api/users/{id}/collection/{mediaId}` | Tambah media ke koleksi (`409` jika duplikat) |
| `DELETE` | `/api/users/{id}/collection/{mediaId}` | Hapus media dari koleksi |

### Creator Studio (role `creator`)

| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/api/studio/media` | Daftar konten milik sendiri |
| `POST` | `/api/studio/media` | Tambah konten (mendukung upload `cover` via `FormData`) |
| `GET` | `/api/studio/media/{id}` | Detail konten milik sendiri (`403` jika bukan pemilik) |
| `PATCH`<br>atau `POST` + `_method=PATCH` | `/api/studio/media/{id}` | Ubah konten dan/atau ganti `cover` (hanya pemilik) |
| `DELETE` | `/api/studio/media/{id}` | Hapus konten beserta file cover (hanya pemilik) |

### Kode Status Error

| Status | Kondisi |
| --- | --- |
| `401` | Tanpa token, token tidak valid, atau token sudah logout |
| `403` | Role tidak sesuai atau bukan pemilik |
| `404` | Resource tidak ditemukan |
| `409` | Media sudah ada di koleksi |
| `422` | Validasi gagal (detail per field di properti `errors`) |

## Upload Cover

- **Field:** `cover` (`multipart/form-data` via `FormData`)
- **Format:** `jpg`, `jpeg`, `png`, `webp` (maks. **2 MB**)
- **Lokasi:** `storage/app/public/covers`, diakses publik lewat `cover_url` dari response API (`http://127.0.0.1:8000/storage/covers/...`)
- **Update file:** frontend mengirim `POST /api/studio/media/{id}` dengan `_method=PATCH` (method spoofing)
- **Pembersihan:** mengganti cover menghapus file lama, dan menghapus konten ikut menghapus file cover

## Pengujian

### 1. Alur Demo Modul 6 (Browser)

**Role `user`**

1. Buka `register.html`, daftarkan akun baru dengan role `user`, lalu login di `login.html`.
2. Pastikan `token` dan `userRole` tersimpan di DevTools → Application → Local Storage, dan katalog tampil di `index.html`.
3. Pastikan menu **Creator Studio** tidak ditampilkan.
4. Buka `studio.html` secara langsung. Pengguna otomatis dialihkan ke `login.html` dengan pesan akses ditolak.

**Role `creator`**

5. Login dengan `creator@flipplay.test` / `password123`.
6. Pastikan menu **Creator Studio** tampil, lalu buka `studio.html`.
7. Submit form dengan data kosong atau tidak valid. Error validasi `422` tampil per field.
8. Tambah konten baru lengkap dengan file cover. Konten langsung tampil di `index.html`, dan `cover_url` bisa dibuka di tab baru.
9. Edit atau hapus salah satu konten lewat Creator Studio.

**Sesi & logout**

10. Hapus `token` di Local Storage, lalu klik aksi protected (mis. **Cek Sesi**, **+ Koleksi**, atau simpan/hapus di Studio). Pengguna dikembalikan ke `login.html` dengan pesan **"Sesi berakhir, silakan login kembali."**
11. Login kembali, lalu klik **Logout**.
12. Coba akses aksi protected (atau kirim request dengan token lama lewat Postman). Request ditolak dengan `401`.

### 2. Postman Collection

1. Impor `postman/FlipPlay-Modul5.postman_collection.json`.
2. Pastikan `php artisan serve` berjalan.
3. Jalankan folder 1–6 secara berurutan.

### 3. Automated Test (PHPUnit)

```powershell
php artisan test
```
