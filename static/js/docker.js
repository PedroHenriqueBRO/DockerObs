/* ═══════════════════════════════════════════════════════════════════════
   DockerObs — Docker Commands & Cards
   Pedrão: github.com/PedroHenriqueBRO
   ═══════════════════════════════════════════════════════════════════════ */

let refreshIntervals = {};

// ── Event delegation for action buttons ──────────────────────────────
// Replaces fragile onclick strings with safe data-* attributes
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;

  const action = btn.dataset.action;
  const type = btn.dataset.type;
  const name = btn.dataset.name;

  switch (action) {
    case 'start':     await startContainer(name); break;
    case 'stop':      await stopContainer(name); break;
    case 'remove':    await removeItem(type, name); break;
    case 'inspect':   await inspectItem(type, name); break;
  }
});

// ── Card Rendering ─────────────────────────────────────────────────────

function renderTable(headers, rows, actions) {
    let html = '<table class="docker-table"><thead><tr>';
    for (const h of headers) html += `<th>${escHtml(h)}</th>`;
    if (actions) html += '<th>Ações</th>';
    html += '</tr></thead><tbody>';
    if (rows.length === 0) {
        html += '<tr><td colspan="99" class="empty-state">Nenhum resultado</td></tr>';
    }
    for (const row of rows) {
        html += '<tr>';
        for (const cell of row) {
            html += `<td>${cell}</td>`;
        }
        if (actions) {
            html += '<td class="actions-cell">';
            for (const a of actions(row)) {
                html += a;
            }
            html += '</td>';
        }
        html += '</tr>';
    }
    html += '</tbody></table>';
    return html;
}

// ── Safe HTML attr escape ──────────────────────────────────────────────
function escHtml(s) {
  if (!s) return '';
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ── Action button builder (safe: uses data-* instead of onclick) ─────
function actionBtn(label, action, type, name, extraClass = '') {
  const safeName = escHtml(name);
  return `<button class="btn-action ${extraClass}" data-action="${action}" data-type="${escHtml(type)}" data-name="${safeName}">${label}</button>`;
}

// ── docker ps ──────────────────────────────────────────────────────────
async function refreshPs() {
    const data = await apiGet('/api/docker/ps');
    const el = document.getElementById('card-ps');
    if (!data.ok) {
        el.innerHTML = `<div class="muted">Erro: ${data.error}</div>`;
        return;
    }
    const lines = data.output ? data.output.split('\n').filter(Boolean) : [];
    const containers = lines.map(l => {
        try { return JSON.parse(l); } catch { return null; }
    }).filter(Boolean);

    const rows = containers.map(c => [
        `<span class="${statusClass(c.State)}">${c.Names || '-'}</span>`,
        truncate(c.Image, 25),
        `<span class="${statusClass(c.State)}">${c.State || '-'}</span>`,
        c.Ports || '-',
    ]);

    // BUG-2 FIXED: Added actions callback
    el.innerHTML = renderTable(
        ['NOME', 'IMAGEM', 'STATUS', 'PORTAS'],
        rows,
        (rdata) => {
            const idx = rows.indexOf(rdata);
            const c = containers[idx];
            if (!c) return [];
            const name = c.Names || '';
            const status = (c.State || '').toLowerCase();
            const isRunning = status.startsWith('running') || status.startsWith('up');
            const btns = [];
            if (isRunning) {
                btns.push(actionBtn('⏸ Parar', 'stop', 'container', name, 'stop'));
            }
            btns.push(actionBtn('⊡ Inspect', 'inspect', 'container', name, 'inspect'));
            return btns;
        }
    );
}

// ── docker container ls -a ────────────────────────────────────────────
async function refreshPsAll() {
    const data = await apiGet('/api/docker/ps-all');
    const el = document.getElementById('card-ps-all');
    if (!data.ok) {
        el.innerHTML = `<div class="muted">Erro: ${data.error}</div>`;
        return;
    }
    const lines = data.output ? data.output.split('\n').filter(Boolean) : [];
    const containers = lines.map(l => {
        try { return JSON.parse(l); } catch { return null; }
    }).filter(Boolean);

    const rows = containers.map(c => [
        `<span class="${statusClass(c.State)}">${c.Names || '-'}</span>`,
        truncate(c.Image, 20),
        `<span class="${statusClass(c.State)}">${c.State || '-'}</span>`,
        c.CreatedAt ? c.CreatedAt.substring(0, 16) : '-',
    ]);

    el.innerHTML = renderTable(
        ['NOME', 'IMAGEM', 'STATUS', 'CRIADO'],
        rows,
        (rdata) => {
            const idx = rows.indexOf(rdata);
            const c = containers[idx];
            if (!c) return [];
            const name = c.Names || '';
            const status = (c.State || '').toLowerCase();
            const isStopped = status.startsWith('exited') || status.startsWith('created') || status.startsWith('remove');
            const isRunning = status.startsWith('running') || status.startsWith('up');
            const btns = [];
            if (isRunning) {
                btns.push(actionBtn('⏸ Parar', 'stop', 'container', name, 'stop'));
            }
            if (isStopped) {
                btns.push(actionBtn('▸ Start', 'start', 'container', name, 'start'));
                btns.push(actionBtn('⊘ Remover', 'remove', 'container', name, 'remove'));
            }
            btns.push(actionBtn('⊡ Inspect', 'inspect', 'container', name, 'inspect'));
            return btns;
        }
    );
}

// ── docker image ls ────────────────────────────────────────────────────
async function refreshImages() {
    const data = await apiGet('/api/docker/images');
    const el = document.getElementById('card-images');
    if (!data.ok) {
        el.innerHTML = `<div class="muted">Erro: ${data.error}</div>`;
        return;
    }
    const lines = data.output ? data.output.split('\n').filter(Boolean) : [];
    const images = lines.map(l => {
        try { return JSON.parse(l); } catch { return null; }
    }).filter(Boolean);

    const rows = images.map(img => [
        truncate(img.Repository || '-', 20),
        img.Tag || '-',
        truncate(img.ID || img.ID || '-', 14),
        img.Size || '-',
    ]);

    el.innerHTML = renderTable(
        ['REPOSITÓRIO', 'TAG', 'IMAGE ID', 'TAMANHO'],
        rows,
        (rdata) => {
            const idx = rows.indexOf(rdata);
            const img = images[idx];
            if (!img) return [];
            const name = img.Repository && img.Tag ? `${img.Repository}:${img.Tag}` : img.ID;
            return [
                actionBtn('⊘ Remover', 'remove', 'image', name, 'remove'),
                actionBtn('⊡ Inspect', 'inspect', 'image', name, 'inspect'),
            ];
        }
    );
}

// ── docker volume ls ───────────────────────────────────────────────────
async function refreshVolumes() {
    const data = await apiGet('/api/docker/volumes');
    const el = document.getElementById('card-volumes');
    if (!data.ok) {
        el.innerHTML = `<div class="muted">Erro: ${data.error}</div>`;
        return;
    }
    const lines = data.output ? data.output.split('\n').filter(Boolean) : [];
    const volumes = lines.map(l => {
        try { return JSON.parse(l); } catch { return null; }
    }).filter(Boolean);

    const rows = volumes.map(v => [
        v.Driver || '-',
        v.Name || '-',
    ]);

    el.innerHTML = renderTable(
        ['DRIVER', 'VOLUME NAME'],
        rows,
        (rdata) => {
            const idx = rows.indexOf(rdata);
            const v = volumes[idx];
            if (!v) return [];
            const name = v.Name || '';
            return [
                actionBtn('⊘ Remover', 'remove', 'volume', name, 'remove'),
                actionBtn('⊡ Inspect', 'inspect', 'volume', name, 'inspect'),
            ];
        }
    );
}

// ── docker network ls ──────────────────────────────────────────────────
async function refreshNetworks() {
    const data = await apiGet('/api/docker/networks');
    const el = document.getElementById('card-networks');
    if (!data.ok) {
        el.innerHTML = `<div class="muted">Erro: ${data.error}</div>`;
        return;
    }
    const lines = data.output ? data.output.split('\n').filter(Boolean) : [];
    const networks = lines.map(l => {
        try { return JSON.parse(l); } catch { return null; }
    }).filter(Boolean);

    const rows = networks.map(n => [
        truncate(n.ID || n.ID || '-', 14),
        n.Name || '-',
        n.Driver || '-',
        n.Scope || '-',
    ]);

    el.innerHTML = renderTable(
        ['NETWORK ID', 'NAME', 'DRIVER', 'SCOPE'],
        rows,
        (rdata) => {
            const idx = rows.indexOf(rdata);
            const n = networks[idx];
            if (!n) return [];
            const name = n.Name || n.ID || '';
            return [
                actionBtn('⊘ Remover', 'remove', 'network', name, 'remove'),
                actionBtn('⊡ Inspect', 'inspect', 'network', name, 'inspect'),
            ];
        }
    );
}

// ── docker container stats ─────────────────────────────────────────────
function renderStats(containers) {
    const el = document.getElementById('card-stats');
    if (!containers || containers.length === 0) {
        el.innerHTML = '<div class="muted">Nenhum container em execução</div>';
        return;
    }

    const rows = containers.map(c => [
        truncate(c.Container || c.ID || '-', 14),
        c.Name ? c.Name.replace(/^\//, '') : '-',
        c.CPUPerc || c.CPU || '-',
        c.MemUsage || '-',
        c.MemPerc || '-',
        c.NetIO || '-',
        c.BlockIO || '-',
    ]);

    el.innerHTML = renderTable(
        ['CONTAINER', 'NAME', 'CPU%', 'MEM USAGE', 'MEM%', 'NET I/O', 'BLOCK I/O'],
        rows
    );
}

// ── Actions (using data-* event delegation above) ────────────────────

async function startContainer(name) {
    const result = await apiPost('/api/docker/start', { container: name });
    if (result.ok) showSuccess(`Container "${name}" iniciado`);
    else showError(`Erro ao iniciar: ${result.error}`);
    refreshPsAll();
    refreshPs();
}

async function stopContainer(name) {
    const result = await apiPost('/api/docker/stop', { container: name });
    if (result.ok) showSuccess(`Container "${name}" parado`);
    else showError(`Erro ao parar: ${result.error}`);
    refreshPsAll();
    refreshPs();
}

async function removeItem(type, name) {
    if (!confirm(`Remover ${type} "${name}"?`)) return;
    const result = await apiPost('/api/docker/remove', { type, name });
    if (result.ok) showSuccess(`${type} "${name}" removido`);
    else showError(`Erro ao remover: ${result.error}`);
    // Refresh everything
    refreshPsAll();
    refreshPs();
    if (type === 'image') refreshImages();
    if (type === 'volume') refreshVolumes();
    if (type === 'network') refreshNetworks();
}

async function inspectItem(type, name) {
    const result = await apiPost('/api/docker/inspect', { type, name });
    if (result.ok && result.parsed) {
        openModal(`Inspect: ${type} — ${name}`, result.parsed);
    } else if (result.ok && result.output) {
        openModal(`Inspect: ${type} — ${name}`, result.output);
    } else {
        showError(`Erro ao inspecionar: ${result.error || 'sem dados'}`);
    }
}

// ── Refresh All ────────────────────────────────────────────────────────
async function refreshAllCards() {
    refreshPs();
    refreshPsAll();
    refreshImages();
    refreshVolumes();
    refreshNetworks();
}

function refreshCard(name) {
    switch (name) {
        case 'ps': refreshPs(); break;
        case 'ps-all': refreshPsAll(); break;
        case 'images': refreshImages(); break;
        case 'volumes': refreshVolumes(); break;
        case 'networks': refreshNetworks(); break;
    }
}

// ── Auto-refresh (10s interval) ────────────────────────────────────────
function startAutoRefresh() {
    refreshIntervals.main = setInterval(() => {
        const active = document.querySelector('.section.active');
        if (active && active.id === 'section-observabilidade') {
            refreshAllCards();
        }
    }, 10000);
}

document.addEventListener('DOMContentLoaded', startAutoRefresh);
