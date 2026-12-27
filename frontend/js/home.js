/**
 * Handler halaman utama (Katalog Publik FlipPlay).
 *
 * Menampilkan data dari GET /api/media dengan pencarian, filter, pagination,
 * modal detail (termasuk URL cover dari API), dan fitur Koleksi Saya (protected route).
 */

const homeState = {
    page: 1,
    search: '',
    type: '',
    status: '',
    items: [],
};

document.addEventListener('DOMContentLoaded', () => {
    const flash = consumeFlash();
    if (flash) {
        const bannerEl = document.querySelector('#home-banner');
        setBanner(bannerEl, flash.type || 'info', flash.message);
    }

    bindHomeEvents();
    loadCatalog(1);
});

function bindHomeEvents() {
    const filterForm = document.querySelector('#filter-form');
    const resetBtn = document.querySelector('#reset-filter-btn');
    const collectionMenuBtn = document.querySelector('#my-collection-menu');
    const closeDetailBtn = document.querySelector('#close-detail-modal');
    const closeCollectionBtn = document.querySelector('#close-collection-modal');
    const detailBackdrop = document.querySelector('#detail-modal');
    const collectionBackdrop = document.querySelector('#collection-modal');

    if (filterForm) {
        filterForm.addEventListener('submit', (event) => {
            event.preventDefault();
            homeState.search = document.querySelector('#filter-search').value.trim();
            homeState.type = document.querySelector('#filter-type').value;
            homeState.status = document.querySelector('#filter-status').value;
            loadCatalog(1);
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            document.querySelector('#filter-search').value = '';
            document.querySelector('#filter-type').value = '';
            document.querySelector('#filter-status').value = '';
            homeState.search = '';
            homeState.type = '';
            homeState.status = '';
            loadCatalog(1);
        });
    }

    if (collectionMenuBtn) {
        collectionMenuBtn.addEventListener('click', openCollectionModal);
    }

    const checkSessionBtn = document.querySelector('#check-session-btn');
    if (checkSessionBtn) {
        checkSessionBtn.addEventListener('click', verifyProtectedSession);
    }

    if (closeDetailBtn) closeDetailBtn.addEventListener('click', () => closeModal(detailBackdrop));
    if (closeCollectionBtn) closeCollectionBtn.addEventListener('click', () => closeModal(collectionBackdrop));

    [detailBackdrop, collectionBackdrop].forEach((backdrop) => {
        if (!backdrop) return;
        backdrop.addEventListener('click', (event) => {
            if (event.target === backdrop) closeModal(backdrop);
        });
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeModal(detailBackdrop);
            closeModal(collectionBackdrop);
        }
    });
}

async function loadCatalog(page = 1) {
    homeState.page = page;
    const statusEl = document.querySelector('#catalog-state');
    const gridEl = document.querySelector('#media-grid');
    const paginationEl = document.querySelector('#pagination');
    const countEl = document.querySelector('#catalog-count');

    gridEl.innerHTML = '';
    paginationEl.innerHTML = '';
    statusEl.className = 'state-box';
    statusEl.innerHTML = `
        <span class="spinner spinner-lg" aria-hidden="true"></span>
        <span>Memuat katalog FlipPlay dari API...</span>
    `;

    const params = new URLSearchParams();
    params.set('page', String(page));
    if (homeState.search) params.set('search', homeState.search);
    if (homeState.type) params.set('type', homeState.type);
    if (homeState.status) params.set('status', homeState.status);

    try {
        const result = await apiFetch(`/media?${params.toString()}`, {
            skipAuthRedirect: true,
        });

        const items = Array.isArray(result?.data) ? result.data : [];
        homeState.items = items;

        if (countEl) {
            const total = result?.meta?.total ?? items.length;
            countEl.textContent = `${total} konten tersedia`;
        }

        if (items.length === 0) {
            statusEl.className = 'state-box';
            statusEl.innerHTML = `
                <h3>Belum ada konten yang cocok</h3>
                <p>Coba ubah filter pencarian atau tambahkan konten baru lewat Creator Studio.</p>
            `;
            return;
        }

        statusEl.className = 'hidden';
        gridEl.innerHTML = items.map(renderMediaCard).join('');
        bindCardActions(gridEl);
        renderPagination(result?.meta);
    } catch (error) {
        if (countEl) countEl.textContent = '';
        statusEl.className = 'state-box';
        statusEl.innerHTML = `
            <h3>Gagal memuat katalog</h3>
            <p>${escapeHtml(error.message)}</p>
            <button type="button" class="btn btn-primary btn-sm" id="retry-catalog-btn">Coba Lagi</button>
        `;
        const retryBtn = document.querySelector('#retry-catalog-btn');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => loadCatalog(page));
        }
    }
}

function renderMediaCard(item) {
    const coverSrc = safeUrl(item.cover_url);
    const coverHtml = coverSrc
        ? `<img src="${escapeHtml(coverSrc)}" alt="Cover ${escapeHtml(item.title)}" loading="lazy">`
        : `<div class="cover-placeholder">
               <span class="glyph">${typeGlyph(item.type)}</span>
               <span>${escapeHtml(formatType(item.type))}</span>
           </div>`;

    const genres = Array.isArray(item.genres) ? item.genres.slice(0, 3) : [];
    const genresHtml = genres
        .map((g) => `<span class="chip">${escapeHtml(g)}</span>`)
        .join('');

    const statusClass = ['finished', 'current', 'upcoming'].includes(item.status)
        ? item.status
        : 'current';

    return `
        <article class="media-card">
            <div class="media-cover">
                ${coverHtml}
                <span class="badge-type">${escapeHtml(formatType(item.type))}</span>
                <span class="badge-score">★ ${escapeHtml(Number(item.score ?? 0).toFixed(1))}</span>
            </div>
            <div class="media-body">
                <h3 class="media-title">${escapeHtml(item.title)}</h3>
                <div class="media-meta">
                    <span>${escapeHtml(item.year)}</span>
                    <span>•</span>
                    <span>${escapeHtml(item.total_units)} ${escapeHtml(item.unit_name || 'unit')}</span>
                    <span class="status-pill ${statusClass}">${escapeHtml(formatStatus(item.status))}</span>
                </div>
                <div class="chip-list">${genresHtml}</div>
                <div class="media-footer">
                    <button type="button" class="btn btn-secondary btn-sm" data-detail-id="${escapeHtml(item.id)}">
                        Detail
                    </button>
                    <button type="button" class="btn btn-primary btn-sm" data-save-id="${escapeHtml(item.id)}">
                        + Koleksi
                    </button>
                </div>
            </div>
        </article>
    `;
}

function bindCardActions(gridEl) {
    gridEl.querySelectorAll('[data-detail-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = Number(btn.dataset.detailId);
            const item = homeState.items.find((m) => m.id === id);
            if (item) openDetailModal(item);
        });
    });

    gridEl.querySelectorAll('[data-save-id]').forEach((btn) => {
        btn.addEventListener('click', () => addToCollection(Number(btn.dataset.saveId), btn));
    });
}

function renderPagination(meta) {
    const paginationEl = document.querySelector('#pagination');
    if (!paginationEl || !meta || meta.last_page <= 1) return;

    const prevDisabled = meta.current_page <= 1 ? 'disabled' : '';
    const nextDisabled = meta.current_page >= meta.last_page ? 'disabled' : '';

    paginationEl.innerHTML = `
        <button type="button" class="btn btn-secondary btn-sm" id="prev-page-btn" ${prevDisabled}>
            ← Sebelumnya
        </button>
        <span class="pagination-info">Halaman ${escapeHtml(meta.current_page)} dari ${escapeHtml(meta.last_page)}</span>
        <button type="button" class="btn btn-secondary btn-sm" id="next-page-btn" ${nextDisabled}>
            Berikutnya →
        </button>
    `;

    const prevBtn = document.querySelector('#prev-page-btn');
    const nextBtn = document.querySelector('#next-page-btn');
    if (prevBtn) prevBtn.addEventListener('click', () => loadCatalog(meta.current_page - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => loadCatalog(meta.current_page + 1));
}

function openDetailModal(item) {
    const modal = document.querySelector('#detail-modal');
    const titleEl = document.querySelector('#detail-modal-title');
    const bodyEl = document.querySelector('#detail-modal-body');

    const coverSrc = safeUrl(item.cover_url);
    const genres = Array.isArray(item.genres) ? item.genres : [];

    titleEl.textContent = item.title;
    bodyEl.innerHTML = `
        ${coverSrc ? `<img class="modal-cover" src="${escapeHtml(coverSrc)}" alt="Cover ${escapeHtml(item.title)}">` : ''}
        <div class="chip-list" style="margin-bottom: 12px;">
            ${genres.map((g) => `<span class="chip">${escapeHtml(g)}</span>`).join('')}
        </div>
        <div class="detail-grid">
            <div class="detail-cell">
                <span>Tipe</span>
                <strong>${escapeHtml(formatType(item.type))}</strong>
            </div>
            <div class="detail-cell">
                <span>Status</span>
                <strong>${escapeHtml(formatStatus(item.status))}</strong>
            </div>
            <div class="detail-cell">
                <span>Tahun Rilis</span>
                <strong>${escapeHtml(item.year)}</strong>
            </div>
            <div class="detail-cell">
                <span>Skor</span>
                <strong>★ ${escapeHtml(Number(item.score ?? 0).toFixed(1))} / 10</strong>
            </div>
            <div class="detail-cell">
                <span>Jumlah</span>
                <strong>${escapeHtml(item.total_units)} ${escapeHtml(item.unit_name || 'unit')}</strong>
            </div>
            <div class="detail-cell">
                <span>Studio / Kreator</span>
                <strong>${escapeHtml(item.creator || '-')}</strong>
            </div>
        </div>
        ${
            coverSrc
                ? `<div class="detail-cell" style="margin-top: 8px;">
                       <span>URL Cover dari API</span>
                       <a class="studio-item-url" href="${escapeHtml(coverSrc)}" target="_blank" rel="noopener noreferrer">
                           ${escapeHtml(coverSrc)}
                       </a>
                   </div>`
                : `<p class="form-hint">Konten ini belum memiliki gambar cover.</p>`
        }
    `;

    openModal(modal);
}

/**
 * Aksi protected di halaman utama: memanggil /auth/me lalu menambahkan media ke koleksi.
 * Jika token dihapus dari DevTools atau sudah logout, backend membalas 401 dan
 * apiFetch() otomatis mengembalikan pengguna ke login.html dengan pesan sesi berakhir.
 */
async function addToCollection(mediaId, button) {
    setButtonLoading(button, true, 'Menyimpan...');

    try {
        const me = await apiFetch('/auth/me');
        const userId = me?.user?.id;
        if (!userId) {
            throw new Error('Profil pengguna tidak ditemukan.');
        }

        await apiFetch(`/users/${userId}/collection/${mediaId}`, {
            method: 'POST',
        });

        showToast('Konten berhasil ditambahkan ke koleksi kamu.', 'success');
    } catch (error) {
        if (error.status === 401) return;
        if (error.status === 409) {
            showToast('Konten ini sudah ada di koleksi kamu.', 'warning');
        } else if (error.status === 403) {
            showToast(error.message || 'Kamu tidak memiliki akses untuk aksi ini.', 'error');
        } else {
            showToast(error.message || 'Gagal menambahkan ke koleksi.', 'error');
        }
    } finally {
        setButtonLoading(button, false);
    }
}

async function openCollectionModal() {
    const modal = document.querySelector('#collection-modal');
    const bodyEl = document.querySelector('#collection-modal-body');

    openModal(modal);
    bodyEl.innerHTML = `
        <div class="state-box">
            <span class="spinner spinner-lg" aria-hidden="true"></span>
            <span>Memuat koleksi dari API...</span>
        </div>
    `;

    try {
        const me = await apiFetch('/auth/me');
        const userId = me?.user?.id;
        const result = await apiFetch(`/users/${userId}/collection`);
        const items = Array.isArray(result?.data) ? result.data : [];

        if (items.length === 0) {
            bodyEl.innerHTML = `
                <div class="state-box">
                    <h3>Koleksimu masih kosong</h3>
                    <p>Klik tombol <strong>+ Koleksi</strong> pada salah satu konten di halaman utama.</p>
                </div>
            `;
            return;
        }

        bodyEl.innerHTML = `
            <div class="collection-list">
                ${items
                    .map(
                        (item) => `
                    <div class="collection-row">
                        <div>
                            <strong>${escapeHtml(item.title)}</strong>
                            <div class="media-meta">
                                <span>${escapeHtml(formatType(item.type))}</span>
                                <span>•</span>
                                <span>${escapeHtml(item.year)}</span>
                                <span>•</span>
                                <span>★ ${escapeHtml(Number(item.score ?? 0).toFixed(1))}</span>
                            </div>
                        </div>
                        <button
                            type="button"
                            class="btn btn-danger btn-sm"
                            data-remove-collection="${escapeHtml(item.id)}"
                        >
                            Hapus
                        </button>
                    </div>
                `
                    )
                    .join('')}
            </div>
        `;

        bodyEl.querySelectorAll('[data-remove-collection]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const confirmed = confirm('Hapus konten ini dari koleksi kamu?');
                if (!confirmed) return;

                setButtonLoading(btn, true, 'Menghapus...');
                try {
                    await apiFetch(`/users/${userId}/collection/${btn.dataset.removeCollection}`, {
                        method: 'DELETE',
                    });
                    showToast('Konten dihapus dari koleksi.', 'success');
                    openCollectionModal();
                } catch (error) {
                    if (error.status === 401) return;
                    showToast(error.message || 'Gagal menghapus dari koleksi.', 'error');
                    setButtonLoading(btn, false);
                }
            });
        });
    } catch (error) {
        if (error.status === 401) return;
        bodyEl.innerHTML = `
            <div class="alert alert-danger">${escapeHtml(error.message || 'Gagal memuat koleksi.')}</div>
        `;
    }
}

async function verifyProtectedSession() {
    try {
        const result = await apiFetch('/auth/me');
        showToast(
            `Sesi aktif: ${result.user.name} (${result.user.role}).`,
            'success'
        );
    } catch (error) {
        if (error.status === 401) return;
        showToast(error.message || 'Gagal memverifikasi sesi.', 'error');
    }
}

function openModal(modal) {
    if (!modal) return;
    modal.classList.remove('hidden');
}

function closeModal(modal) {
    if (!modal) return;
    modal.classList.add('hidden');
}
