/* ═══════════════════════════════════════════════════════════════════════
   DockerObs — App Controller (Routing, Modal, Toast, Helpers)
   Auditoria: Pedro Reis · github.com/PedroHenriqueBRO
   ═══════════════════════════════════════════════════════════════════════ */

// ── Routing ────────────────────────────────────────────────────────────
const sections = ['observabilidade', 'dockerfile', 'compose', 'swarm'];

function navigateTo(section) {
    if (!sections.includes(section)) section = 'observabilidade';

    // Hide all sections
    document.querySelectorAll('.section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

    // Show target section
    const sectionEl = document.getElementById(`section-${section}`);
    if (sectionEl) sectionEl.classList.add('active');

    // Highlight nav
    const navItem = document.querySelector(`.nav-item[data-section="${section}"]`);
    if (navItem) navItem.classList.add('active');

    // Stats subscribe/unsubscribe
    if (section === 'observabilidade') {
        if (typeof subscribeStats === 'function') subscribeStats();
    } else {
        if (typeof unsubscribeStats === 'function') unsubscribeStats();
    }

    // Refresh on enter
    if (section === 'observabilidade') {
        refreshAllCards();
    } else {
        loadFileList(section);
    }
}

// Hash-based routing
window.addEventListener('hashchange', () => {
    const section = location.hash.replace('#', '') || 'observabilidade';
    navigateTo(section);
});

// ── API Helper ─────────────────────────────────────────────────────────
async function apiGet(url) {
    try {
        const res = await fetch(url);
        return await res.json();
    } catch (e) {
        return { ok: false, error: e.message };
    }
}

async function apiPost(url, data) {
    try {
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        return await res.json();
    } catch (e) {
        return { ok: false, error: e.message };
    }
}

// ── Toast Notifications ────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 4000) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.3s';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

function showError(msg) { showToast(msg, 'error', 5000); }
function showSuccess(msg) { showToast(msg, 'success', 3000); }

// ── Inspect Modal ──────────────────────────────────────────────────────
let currentInspectJson = '';

function openModal(title, jsonContent) {
    document.getElementById('modal-title').textContent = title;
    const display = document.getElementById('modal-json');

    if (typeof jsonContent === 'object') {
        currentInspectJson = JSON.stringify(jsonContent, null, 2);
    } else {
        currentInspectJson = jsonContent;
    }

    display.textContent = currentInspectJson;
    document.getElementById('inspect-modal').style.display = 'flex';
    document.addEventListener('keydown', modalKeyHandler);
}

function closeModal() {
    document.getElementById('inspect-modal').style.display = 'none';
    document.removeEventListener('keydown', modalKeyHandler);
}

function modalKeyHandler(e) {
    if (e.key === 'Escape') closeModal();
}

function copyInspectJson() {
    navigator.clipboard.writeText(currentInspectJson)
        .then(() => showSuccess('JSON copiado!'))
        .catch(() => showError('Falha ao copiar'));
}

// Close modal on backdrop click
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop')) closeModal();
});

// ── Status helpers ─────────────────────────────────────────────────────
function statusClass(status) {
    const s = (status || '').toLowerCase();
    if (s.startsWith('running') || s.startsWith('up')) return 'status-running';
    if (s.startsWith('exited') || s.startsWith('remove')) return 'status-exited';
    if (s.startsWith('paused')) return 'status-paused';
    if (s.startsWith('created')) return 'status-created';
    return '';
}

function truncate(s, max = 30) {
    if (!s) return '-';
    return s.length > max ? s.substring(0, max) + '…' : s;
}

// ── Init ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const section = location.hash.replace('#', '') || 'observabilidade';
    navigateTo(section);
});
