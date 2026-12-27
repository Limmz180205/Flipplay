/**
 * Handler halaman Login dan Register FlipPlay.
 */

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.querySelector('#login-form');
    const registerForm = document.querySelector('#register-form');

    if (loginForm) {
        initLoginPage(loginForm);
    }
    if (registerForm) {
        initRegisterPage(registerForm);
    }
});

function initLoginPage(form) {
    const bannerEl = document.querySelector('#auth-banner');
    const submitBtn = form.querySelector('button[type="submit"]');
    const emailInput = form.querySelector('[name="email"]');
    const passwordInput = form.querySelector('[name="password"]');

    // Tampilkan pesan redirect (sesi berakhir / route guard / setelah register / setelah logout)
    const flash = consumeFlash();
    if (flash) {
        setBanner(bannerEl, flash.type || 'info', flash.message);
    } else {
        const params = new URLSearchParams(window.location.search);
        const reason = params.get('reason');
        if (reason === 'expired') {
            setBanner(bannerEl, 'warning', 'Sesi berakhir, silakan login kembali.');
        } else if (reason === 'unauthorized') {
            setBanner(bannerEl, 'danger', 'Akses ditolak. Halaman Creator Studio hanya untuk pengguna dengan role creator.');
        } else if (reason === 'registered') {
            setBanner(bannerEl, 'success', 'Registrasi berhasil! Silakan login dengan akun barumu.');
        }
    }

    const prefillEmail = new URLSearchParams(window.location.search).get('email');
    if (prefillEmail && emailInput) {
        emailInput.value = prefillEmail;
    }

    // Tombol cepat untuk mengisi kredensial akun demo saat presentasi
    document.querySelectorAll('[data-demo-email]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (emailInput) emailInput.value = btn.dataset.demoEmail || '';
            if (passwordInput) passwordInput.value = btn.dataset.demoPassword || '';
            clearFieldErrors(form);
            setBanner(bannerEl, '', '');
        });
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearFieldErrors(form);
        setBanner(bannerEl, '', '');
        setButtonLoading(submitBtn, true, 'Masuk...');

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        try {
            // Login memakai fetch manual (bukan apiFetch) agar 401 karena salah password
            // tidak dianggap sesi berakhir dan tidak memicu redirect.
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const result = await response.json().catch(() => null);

            if (response.status === 422) {
                showFieldErrors(form, result?.errors);
                setBanner(bannerEl, 'danger', 'Periksa kembali email dan password yang kamu masukkan.');
                return;
            }

            if (response.status === 401) {
                setBanner(bannerEl, 'danger', result?.message || 'Email atau password salah.');
                return;
            }

            if (!response.ok) {
                setBanner(bannerEl, 'danger', result?.message || 'Login gagal. Silakan coba lagi.');
                return;
            }

            if (!result?.token || !result?.user) {
                setBanner(bannerEl, 'danger', 'Respons login dari server tidak lengkap.');
                return;
            }

            saveSession(result.token, result.user);
            setFlash('success', `Selamat datang kembali, ${result.user.name} (${result.user.role})!`);
            window.location.href = 'index.html';
        } catch {
            setBanner(
                bannerEl,
                'danger',
                'Tidak dapat terhubung ke server API. Pastikan backend Laravel berjalan dan CORS sudah diizinkan.'
            );
        } finally {
            setButtonLoading(submitBtn, false);
        }
    });
}

function initRegisterPage(form) {
    const bannerEl = document.querySelector('#auth-banner');
    const submitBtn = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearFieldErrors(form);
        setBanner(bannerEl, '', '');
        setButtonLoading(submitBtn, true, 'Mendaftarkan...');

        const payload = {
            name: form.querySelector('[name="name"]').value.trim(),
            email: form.querySelector('[name="email"]').value.trim(),
            password: form.querySelector('[name="password"]').value,
            role: form.querySelector('[name="role"]').value,
        };

        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json().catch(() => null);

            if (response.status === 422) {
                showFieldErrors(form, result?.errors);
                setBanner(bannerEl, 'danger', 'Registrasi gagal. Perbaiki field yang ditandai di bawah.');
                return;
            }

            if (!response.ok) {
                setBanner(bannerEl, 'danger', result?.message || 'Registrasi gagal. Silakan coba lagi.');
                return;
            }

            setFlash('success', 'Registrasi berhasil! Silakan login dengan akun yang baru dibuat.');
            window.location.href = `login.html?registered=1&email=${encodeURIComponent(payload.email)}`;
        } catch {
            setBanner(
                bannerEl,
                'danger',
                'Tidak dapat terhubung ke server API. Pastikan backend Laravel berjalan dan CORS sudah diizinkan.'
            );
        } finally {
            setButtonLoading(submitBtn, false);
        }
    });
}
