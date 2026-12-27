/**
 * Handler halaman Creator Studio.
 *
 * Route guard:
 * - Pengguna belum login -> dialihkan ke login.html?reason=expired
 * - Pengguna dengan role selain "creator" -> dialihkan ke login.html?reason=unauthorized
 *
 * Seluruh operasi CRUD menggunakan apiFetch() dengan FormData untuk upload cover.
 * Update data menggunakan POST + _method=PATCH (method spoofing Laravel).
 */

const studioState = {
    editingId: null,
    items: [],
    previewObjectUrl: null,
};

// Jalankan route guard secepat mungkin sebelum konten studio di-render
(function enforceCreatorGuard() {
    const token = getToken();
    const role = getUserRole();

    if (!token) {
        setFlash('warning', 'Silakan login terlebih dahulu untuk membuka Creator Studio.');
        window.location.replace('login.html?reason=expired');
        return;
    }

    if (role !== 'creator') {
        setFlash('danger', 'Akses ditolak. Creator Studio hanya dapat dibuka oleh akun dengan role creator.');
        window.location.replace('login.html?reason=unauthorized');
    }
})();

document.addEventListener('DOMContentLoaded', () => {
    const token = getToken();
    const role = getUserRole();
    if (!token || role !== 'creator') return;

    bindStudioEvents();
    loadStudioMedia(1);
});

function bindStudioEvents() {
    const form = document.querySelector('#studio-form');
    const cancelBtn = document.querySelector('#cancel-edit-btn');
    const coverInput = document.querySelector('#field-cover');
    const refreshBtn = document.querySelector('#refresh-studio-btn');
    const verifyBtn = document.querySelector('#verify-session-btn');

    if (form) {
        form.addEventListener('submit', handleStudioSubmit);
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', resetStudioForm);
    }

    if (coverInput) {
        coverInput.addEventListener('change', handleCoverPreview);
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => loadStudioMedia(1));
    }

    if (verifyBtn) {
        verifyBtn.addEventListener('click', async () => {
            setButtonLoading(verifyBtn, true, 'Memeriksa...');
            try {
                const me = await apiFetch('/auth/me');
                showToast(`Sesi creator aktif: ${me.user.name} (${me.user.role}).`, 'success');
            } catch (error) {
                if (error.status === 401) return;
                showToast(error.message || 'Gagal memeriksa sesi.', 'error');
            } finally {
                setButtonLoading(verifyBtn, false);
            }
        });
    }
}

function handleCoverPreview(event) {
    const file = event.target.files?.[0];
    const previewEl = document.querySelector('#cover-preview');
    if (!previewEl) return;

    if (studioState.previewObjectUrl) {
        URL.revokeObjectURL(studioState.previewObjectUrl);
        studioState.previewObjectUrl = null;
    }

    if (!file) {
        if (studioState.editingId) {
            const current = studioState.items.find((i) => i.id === studioState.editingId);
            const coverSrc = safeUrl(current?.cover_url);
            if (coverSrc) {
                previewEl.innerHTML = `<img src="${escapeHtml(coverSrc)}" alt="Cover saat ini">`;
                return;
            }
        }
        previewEl.textContent = 'Pratinjau gambar cover akan tampil di sini';
        return;
    }

    studioState.previewObjectUrl = URL.createObjectURL(file);
    previewEl.innerHTML = `<img src="${escapeHtml(studioState.previewObjectUrl)}" alt="Pratinjau cover">`;
}

async function loadStudioMedia(page = 1) {
    const stateEl = document.querySelector('#studio-list-state');
    const listEl = document.querySelector('#studio-list');
    const bannerEl = document.querySelector('#studio-banner');
    const countEl = document.querySelector('#studio-count');

    listEl.innerHTML = '';
    setBanner(bannerEl, '', '');
    stateEl.className = 'state-box';
    stateEl.innerHTML = `
        <span class="spinner spinner-lg" aria-hidden="true"></span>
        <span>Memuat konten milikmu dari Creator Studio...</span>
    `;

    try {
        const result = await apiFetch(`/studio/media?page=${page}`);
        const items = Array.isArray(result?.data) ? result.data : [];
        studioState.items = items;

        if (countEl) {
            countEl.textContent = `${result?.meta?.total ?? items.length} konten`;
        }

        if (items.length === 0) {
            stateEl.className = 'state-box';
            stateEl.innerHTML = `
                <h3>Belum ada konten di studio kamu</h3>
                <p>Gunakan form di sebelah kiri untuk menambahkan konten pertama lengkap dengan cover.</p>
            `;
            return;
        }

        stateEl.className = 'hidden';
        listEl.innerHTML = items.map(renderStudioItem).join('');
        bindStudioItemActions(listEl);
    } catch (error) {
        if (error.status === 401) return;

        if (error.status === 403) {
            setBanner(bannerEl, 'danger', error.message || 'Akses ditolak (403). Hanya creator yang dapat mengakses Creator Studio.');
        }

        stateEl.className = 'state-box';
        stateEl.innerHTML = `
            <h3>Tidak dapat memuat konten studio</h3>
            <p>${escapeHtml(error.message)}</p>
            <button type="button" class="btn btn-primary btn-sm" id="retry-studio-btn">Coba Lagi</button>
        `;
        const retryBtn = document.querySelector('#retry-studio-btn');
        if (retryBtn) retryBtn.addEventListener('click', () => loadStudioMedia(page));
    }
}

function renderStudioItem(item) {
    const coverSrc = safeUrl(item.cover_url);
    const thumbHtml = coverSrc
        ? `<img src="${escapeHtml(coverSrc)}" alt="Cover ${escapeHtml(item.title)}" loading="lazy">`
        : `<div class="cover-placeholder">
               <span class="glyph">${typeGlyph(item.type)}</span>
               <span>No Cover</span>
           </div>`;

    const urlHtml = coverSrc
        ? `<a class="studio-item-url" href="${escapeHtml(coverSrc)}" target="_blank" rel="noopener noreferrer">
               ↗ ${escapeHtml(coverSrc)}
           </a>`
        : `<span class="form-hint">Belum ada cover diunggah</span>`;

    return `
        <article class="studio-item">
            <div class="studio-thumb">${thumbHtml}</div>
            <div class="studio-item-info">
                <h3>${escapeHtml(item.title)}</h3>
                <div class="studio-item-meta">
                    <span>${escapeHtml(formatType(item.type))}</span>
                    <span>•</span>
                    <span>${escapeHtml(item.year)}</span>
                    <span>•</span>
                    <span>★ ${escapeHtml(Number(item.score ?? 0).toFixed(1))}</span>
                    <span>•</span>
                    <span>${escapeHtml(item.total_units)} ${escapeHtml(item.unit_name || 'unit')}</span>
                    <span class="status-pill ${escapeHtml(item.status)}">${escapeHtml(formatStatus(item.status))}</span>
                </div>
                ${urlHtml}
            </div>
            <div class="studio-item-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-id="${escapeHtml(item.id)}">
                    Edit
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-id="${escapeHtml(item.id)}">
                    Hapus
                </button>
            </div>
        </article>
    `;
}

function bindStudioItemActions(listEl) {
    listEl.querySelectorAll('[data-edit-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = Number(btn.dataset.editId);
            const item = studioState.items.find((m) => m.id === id);
            if (item) startEditing(item);
        });
    });

    listEl.querySelectorAll('[data-delete-id]').forEach((btn) => {
        btn.addEventListener('click', () => deleteStudioItem(Number(btn.dataset.deleteId), btn));
    });
}

function startEditing(item) {
    const form = document.querySelector('#studio-form');
    const heading = document.querySelector('#studio-form-title');
    const submitBtn = document.querySelector('#studio-submit-btn');
    const cancelBtn = document.querySelector('#cancel-edit-btn');
    const previewEl = document.querySelector('#cover-preview');
    const bannerEl = document.querySelector('#studio-form-banner');

    clearFieldErrors(form);
    setBanner(bannerEl, 'info', `Mode edit: "${item.title}". Kosongkan input cover jika tidak ingin mengganti gambar.`);

    studioState.editingId = item.id;
    heading.textContent = 'Edit Konten';
    submitBtn.innerHTML = 'Simpan Perubahan';
    submitBtn.dataset.originalHtml = 'Simpan Perubahan';
    cancelBtn.classList.remove('hidden');

    form.querySelector('[name="title"]').value = item.title ?? '';
    form.querySelector('[name="type"]').value = item.type ?? 'anime';
    form.querySelector('[name="year"]').value = item.year ?? '';
    form.querySelector('[name="score"]').value = item.score ?? '';
    form.querySelector('[name="status"]').value = item.status ?? 'finished';
    form.querySelector('[name="total_units"]').value = item.total_units ?? '';
    form.querySelector('[name="creator"]').value = item.creator ?? '';
    form.querySelector('[name="genres"]').value = Array.isArray(item.genres)
        ? item.genres.join(', ')
        : '';
    form.querySelector('[name="cover"]').value = '';

    const coverSrc = safeUrl(item.cover_url);
    previewEl.innerHTML = coverSrc
        ? `<img src="${escapeHtml(coverSrc)}" alt="Cover saat ini">`
        : 'Belum ada cover saat ini';

    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetStudioForm() {
    const form = document.querySelector('#studio-form');
    const heading = document.querySelector('#studio-form-title');
    const submitBtn = document.querySelector('#studio-submit-btn');
    const cancelBtn = document.querySelector('#cancel-edit-btn');
    const previewEl = document.querySelector('#cover-preview');
    const bannerEl = document.querySelector('#studio-form-banner');

    if (studioState.previewObjectUrl) {
        URL.revokeObjectURL(studioState.previewObjectUrl);
        studioState.previewObjectUrl = null;
    }

    studioState.editingId = null;
    form.reset();
    clearFieldErrors(form);
    setBanner(bannerEl, '', '');
    heading.textContent = 'Tambah Konten Baru';
    submitBtn.innerHTML = 'Simpan Konten';
    submitBtn.dataset.originalHtml = 'Simpan Konten';
    cancelBtn.classList.add('hidden');
    previewEl.textContent = 'Pratinjau gambar cover akan tampil di sini';
}

function buildStudioFormData(form) {
    const formData = new FormData();

    const textFields = ['title', 'type', 'year', 'score', 'status', 'total_units', 'creator'];
    textFields.forEach((field) => {
        const el = form.querySelector(`[name="${field}"]`);
        const value = el ? el.value.trim() : '';
        formData.append(field, value);
    });

    // Backend mengharapkan genres sebagai array (genres[])
    const genresRaw = form.querySelector('[name="genres"]').value;
    const genres = genresRaw
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);

    genres.forEach((genre) => {
        formData.append('genres[]', genre);
    });

    // Hanya lampirkan file jika pengguna benar-benar memilih gambar baru
    const coverFile = form.querySelector('[name="cover"]').files?.[0];
    if (coverFile) {
        formData.append('cover', coverFile);
    }

    return formData;
}

async function handleStudioSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const submitBtn = document.querySelector('#studio-submit-btn');
    const bannerEl = document.querySelector('#studio-form-banner');

    clearFieldErrors(form);
    setBanner(bannerEl, '', '');

    const isEditing = studioState.editingId !== null;
    setButtonLoading(submitBtn, true, isEditing ? 'Memperbarui...' : 'Mengunggah...');

    const formData = buildStudioFormData(form);
    let endpoint = '/studio/media';

    if (isEditing) {
        // Method spoofing Laravel agar multipart/form-data (upload file) terbaca pada PATCH
        formData.append('_method', 'PATCH');
        endpoint = `/studio/media/${studioState.editingId}`;
    }

    try {
        const result = await apiFetch(endpoint, {
            method: 'POST',
            body: formData,
        });

        const saved = result?.data;
        showToast(
            isEditing
                ? `Konten "${saved?.title || ''}" berhasil diperbarui.`
                : `Konten "${saved?.title || ''}" berhasil ditambahkan.`,
            'success'
        );

        resetStudioForm();
        await loadStudioMedia(1);
    } catch (error) {
        if (error.status === 401) return;

        if (error.status === 422) {
            showFieldErrors(form, error.body?.errors);
            setBanner(bannerEl, 'danger', 'Validasi gagal. Perbaiki field yang ditandai di bawah.');
        } else if (error.status === 403) {
            setBanner(bannerEl, 'danger', error.message || 'Akses ditolak (403). Kamu tidak punya izin untuk aksi ini.');
        } else if (error.status === 404) {
            setBanner(bannerEl, 'warning', 'Konten tidak ditemukan, mungkin sudah dihapus sebelumnya.');
            resetStudioForm();
            loadStudioMedia(1);
        } else {
            setBanner(bannerEl, 'danger', error.message || 'Gagal menyimpan konten.');
        }
    } finally {
        setButtonLoading(submitBtn, false);
    }
}

async function deleteStudioItem(mediaId, button) {
    const item = studioState.items.find((m) => m.id === mediaId);
    const label = item ? `"${item.title}"` : 'konten ini';
    const confirmed = confirm(`Yakin ingin menghapus ${label}? File cover terkait juga akan dihapus.`);
    if (!confirmed) return;

    setButtonLoading(button, true, 'Menghapus...');

    try {
        await apiFetch(`/studio/media/${mediaId}`, {
            method: 'DELETE',
        });

        if (studioState.editingId === mediaId) {
            resetStudioForm();
        }

        showToast(`Konten ${label} berhasil dihapus.`, 'success');
        await loadStudioMedia(1);
    } catch (error) {
        if (error.status === 401) return;

        if (error.status === 403) {
            showToast(error.message || 'Kamu tidak berhak menghapus konten ini (403).', 'error');
        } else if (error.status === 404) {
            showToast('Konten tidak ditemukan, mungkin sudah terhapus.', 'warning');
            await loadStudioMedia(1);
        } else {
            showToast(error.message || 'Gagal menghapus konten.', 'error');
        }
    } finally {
        setButtonLoading(button, false);
    }
}
