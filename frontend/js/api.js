/**
 * Modul helper terpusat FlipPlay Frontend.
 *
 * Seluruh request ke API (selain login/register awal) melalui apiFetch()
 * sehingga base URL, Bearer token, penanganan FormData, error response,
 * dan deteksi sesi berakhir (401) konsisten di semua halaman.
 */

const FLASH_STORAGE_KEY = 'flipplay_flash';

function getToken() {
    return localStorage.getItem('token');
}

function getUserRole() {
    return localStorage.getItem('userRole');
}

function getStoredUser() {
    try {
        const raw = localStorage.getItem('user');
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function saveSession(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('userRole', user?.role || 'user');
    localStorage.setItem('user', JSON.stringify(user || null));
}

function clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('user');
}

function setFlash(type, message) {
    sessionStorage.setItem(FLASH_STORAGE_KEY, JSON.stringify({ type, message }));
}

function consumeFlash() {
    const raw = sessionStorage.getItem(FLASH_STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(FLASH_STORAGE_KEY);
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

/**
 * Penanganan global saat token kedaluwarsa, dihapus, atau diblacklist (HTTP 401).
 */
function handleExpiredSession(customMessage) {
    clearSession();
    const message = customMessage || 'Sesi berakhir, silakan login kembali.';
    setFlash('warning', message);

    if (!window.location.pathname.endsWith('login.html')) {
        window.location.href = 'login.html?reason=expired';
    }
}

/**
 * Pembungkus fetch terpusat untuk seluruh endpoint API FlipPlay.
 */
async function apiFetch(endpoint, options = {}) {
    const token = getToken();
    const { skipAuthRedirect = false, ...fetchOptions } = options;

    const headers = {
        Accept: 'application/json',
        ...(fetchOptions.headers || {}),
    };

    // Jangan set Content-Type manual saat body adalah FormData agar browser
    // mengisi multipart/form-data lengkap dengan boundary otomatis.
    if (!(fetchOptions.body instanceof FormData) && fetchOptions.body) {
        headers['Content-Type'] = 'application/json';
    }

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...fetchOptions,
            headers,
        });
    } catch (networkError) {
        const error = new Error(
            'Tidak dapat terhubung ke server API. Pastikan backend Laravel berjalan dan CORS sudah diizinkan.'
        );
        error.status = 0;
        error.cause = networkError;
        throw error;
    }

    if (response.status === 401 && !skipAuthRedirect) {
        const errorBody = await response.json().catch(() => null);
        handleExpiredSession(
            errorBody?.message === 'Unauthenticated.'
                ? 'Sesi berakhir, silakan login kembali.'
                : 'Sesi berakhir, silakan login kembali.'
        );
        const error = new Error('Sesi berakhir, silakan login kembali.');
        error.status = 401;
        error.body = errorBody;
        throw error;
    }

    if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        const error = new Error(errorBody?.message || `Terjadi kesalahan pada server (${response.status}).`);
        error.status = response.status;
        error.body = errorBody;
        throw error;
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

/**
 * Sanitasi teks sebelum dimasukkan ke template HTML untuk mencegah XSS
 * yang bisa mencuri token di localStorage.
 */
function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function safeUrl(url) {
    if (!url) return '';
    try {
        const parsed = new URL(url, window.location.href);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            return parsed.href;
        }
        return '';
    } catch {
        return '';
    }
}

function formatType(type) {
    const map = {
        anime: 'Anime',
        drama: 'Drama',
        manga: 'Manga',
        light_novel: 'Light Novel',
    };
    return map[type] || type || '-';
}

function formatStatus(status) {
    const map = {
        finished: 'Selesai',
        current: 'Ongoing',
        upcoming: 'Mendatang',
    };
    return map[status] || status || '-';
}

function typeGlyph(type) {
    const map = {
        anime: '🎬',
        drama: '🎭',
        manga: '📚',
        light_novel: '📖',
    };
    return map[type] || '▶';
}

function showToast(message, type = 'info', durationMs = 3600) {
    let container = document.querySelector('#toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, durationMs);
}

function setBanner(el, type, message) {
    if (!el) return;
    if (!message) {
        el.className = 'alert hidden';
        el.textContent = '';
        return;
    }
    el.className = `alert alert-${type}`;
    el.textContent = message;
}

function clearFieldErrors(form) {
    if (!form) return;
    form.querySelectorAll('[data-error-for]').forEach((el) => {
        el.textContent = '';
    });
    form.querySelectorAll('.is-invalid').forEach((el) => {
        el.classList.remove('is-invalid');
    });
}

function showFieldErrors(form, errors) {
    if (!form || !errors) return;

    const displayedFields = new Set();

    Object.entries(errors).forEach(([rawField, messages]) => {
        // Petakan error array seperti "genres.0" ke field "genres"
        const field = rawField.split('.')[0];
        if (displayedFields.has(field)) return;

        const message = Array.isArray(messages) ? messages[0] : String(messages);
        const errorEl = form.querySelector(`[data-error-for="${field}"]`);
        const inputEl = form.querySelector(`[name="${field}"]`);

        if (errorEl) {
            errorEl.textContent = message;
            displayedFields.add(field);
        }
        if (inputEl) {
            inputEl.classList.add('is-invalid');
        }
    });
}

function setButtonLoading(button, isLoading, loadingText = 'Memproses...') {
    if (!button) return;
    if (isLoading) {
        if (!button.dataset.originalHtml) {
            button.dataset.originalHtml = button.innerHTML;
        }
        button.disabled = true;
        button.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(loadingText)}</span>`;
    } else {
        button.disabled = false;
        if (button.dataset.originalHtml) {
            button.innerHTML = button.dataset.originalHtml;
        }
    }
}

/**
 * Logout memanggil endpoint /auth/logout untuk mem-blacklist token di server,
 * lalu selalu menghapus token lokal meskipun request logout gagal.
 */
async function logout() {
    const logoutBtn = document.querySelector('#logout-btn');
    setButtonLoading(logoutBtn, true, 'Keluar...');

    try {
        if (getToken()) {
            await apiFetch('/auth/logout', {
                method: 'POST',
                skipAuthRedirect: true,
            });
        }
    } catch {
        // Token tetap dihapus di sisi client meski server menolak (mis. sudah expired).
    } finally {
        clearSession();
        setFlash('success', 'Kamu telah berhasil logout.');
        window.location.href = 'login.html';
    }
}

/**
 * Sinkronisasi tampilan navbar berdasarkan status login dan role pengguna.
 * Catatan: menyembunyikan menu Creator Studio di UI hanya untuk UX;
 * keamanan sesungguhnya tetap dijaga oleh middleware auth:api + role:creator di backend.
 */
function renderNavigation() {
    const token = getToken();
    const role = getUserRole();
    const user = getStoredUser();

    const creatorMenuEl = document.querySelector('#creator-studio-menu');
    const guestActionsEl = document.querySelector('#guest-actions');
    const authActionsEl = document.querySelector('#auth-actions');
    const navUserNameEl = document.querySelector('#nav-user-name');
    const navUserRoleEl = document.querySelector('#nav-user-role');
    const collectionMenuEl = document.querySelector('#my-collection-menu');

    if (creatorMenuEl) {
        if (token && role === 'creator') {
            creatorMenuEl.classList.remove('hidden');
        } else {
            creatorMenuEl.classList.add('hidden');
        }
    }

    if (collectionMenuEl) {
        collectionMenuEl.classList.toggle('hidden', !token);
    }

    if (guestActionsEl && authActionsEl) {
        if (token) {
            guestActionsEl.classList.add('hidden');
            authActionsEl.classList.remove('hidden');

            if (navUserNameEl) {
                navUserNameEl.textContent = user?.name || user?.email || 'Pengguna';
            }
            if (navUserRoleEl) {
                const safeRole = role === 'creator' ? 'creator' : 'user';
                navUserRoleEl.textContent = safeRole;
                navUserRoleEl.className = `role-badge ${safeRole}`;
            }
        } else {
            guestActionsEl.classList.remove('hidden');
            authActionsEl.classList.add('hidden');
        }
    }

    const apiLabel = document.querySelector('#api-url-label');
    if (apiLabel) {
        apiLabel.textContent = API_BASE_URL;
    }

    const logoutBtn = document.querySelector('#logout-btn');
    if (logoutBtn && !logoutBtn.dataset.bound) {
        logoutBtn.dataset.bound = '1';
        logoutBtn.addEventListener('click', logout);
    }
}

document.addEventListener('DOMContentLoaded', renderNavigation);
