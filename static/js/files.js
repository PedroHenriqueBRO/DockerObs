/* ═══════════════════════════════════════════════════════════════════════
   DockerObs — File Browser, Editor, Build, Compose, Swarm
   Auditoria: Pedro Reis · github.com/PedroHenriqueBRO
   ═══════════════════════════════════════════════════════════════════════ */

// ── State ──────────────────────────────────────────────────────────────
const fileState = {
    dockerfile: { pwd: '', currentFile: null, editorTimer: null },
    compose:    { pwd: '', currentFile: null, editorTimer: null },
    swarm:      { pwd: '', currentFile: null, editorTimer: null },
};

const SAVE_DELAY = 1500; // ms debounce for auto-save

// ── File Listing ───────────────────────────────────────────────────────
async function loadFileList(section) {
    const state = fileState[section];
    const data = await apiGet(`/api/files/list?section=${section}&path=${encodeURIComponent(state.pwd)}`);
    const listEl = document.getElementById(`file-list-${section}`);
    const pwdEl = document.getElementById(`pwd-${section}`);

    if (!data.ok) {
        listEl.innerHTML = `<div class="muted">Erro: ${data.error}</div>`;
        return;
    }

    pwdEl.textContent = `▣ /${data.pwd || ''}`;
    state.pwd = data.pwd || '';

    let html = '';
    const entries = data.entries || [];

    // Show ".." to go up if not at root
    if (state.pwd) {
        html += `<div class="file-item dir" data-name=".." onclick="navigateDir('${section}', '..')">
            <span class="file-icon">◁</span>
            <span class="file-item-name">..</span>
            <span class="file-delete-btn" data-section="${section}" data-name=".." data-isdir="true" title="Remover">✕</span>
        </div>`;
    }

    // Show directories first
    const dirs = entries.filter(e => e.is_dir);
    const files = entries.filter(e => !e.is_dir);

    for (const d of dirs) {
        html += `<div class="file-item dir" data-name="${d.name}" onclick="navigateDir('${section}', '${d.name}')">
            <span class="file-icon">▣</span>
            <span class="file-item-name">${d.name}</span>
            <span class="file-delete-btn" data-section="${section}" data-name="${d.name}" data-isdir="true" title="Remover">✕</span>
        </div>`;
    }
    for (const f of files) {
        const icon = isComposeOrSwarmFile(f.name) ? '⧉' : isDockerfileName(f.name) ? '⬡' : '⊞';
        html += `<div class="file-item file" data-name="${f.name}" onclick="selectFile('${section}', '${f.name}')">
            <span class="file-icon">${icon}</span>
            <span class="file-item-name">${f.name}</span>
            <span class="file-delete-btn" data-section="${section}" data-name="${f.name}" data-isdir="false" title="Remover">✕</span>
        </div>`;
    }

    if (entries.length === 0) {
        html = '<div class="empty-state">Pasta vazia</div>';
    }

    listEl.innerHTML = html;
}

function isDockerfileName(name) {
    return name.toLowerCase().includes('dockerfile');
}

function isComposeOrSwarmFile(name) {
    return name.endsWith('.yml') || name.endsWith('.yaml');
}

function navigateDir(section, dirName) {
    const state = fileState[section];
    let newPath;
    if (dirName === '..') {
        // Go up one level
        const parts = state.pwd.split('/').filter(Boolean);
        parts.pop();
        newPath = parts.join('/');
        // Prevent going above the section's base directory
        if (newPath.startsWith('..')) {
            showError('Não é possível navegar acima do diretório base da seção');
            return;
        }
    } else {
        newPath = state.pwd ? `${state.pwd}/${dirName}` : dirName;
    }
    state.pwd = newPath;
    loadFileList(section);
}

// ── File Selection & Editor ────────────────────────────────────────────
async function selectFile(section, fileName) {
    const state = fileState[section];
    const filePath = state.pwd ? `${state.pwd}/${fileName}` : fileName;
    const data = await apiGet(`/api/files/read?section=${section}&path=${encodeURIComponent(filePath)}`);

    if (!data.ok) {
        showError(`Erro ao abrir: ${data.error}`);
        return;
    }

    state.currentFile = filePath;

    // Show editor panel
    const editorEl = document.getElementById(`editor-${section}`);
    editorEl.style.display = 'flex';

    // Set filename
    document.getElementById(`filename-${section}`).textContent = fileName;
    document.getElementById(`code-editor-${section}`).value = data.content || '';
    document.getElementById(`save-indicator-${section}`).textContent = '✔ Carregado';

    // For compose, auto-set file field in deploy if applicable
    if (section === 'compose' || section === 'swarm') {
        const flagField = section === 'swarm' ? 'compose-file-swarm' : null;
        if (flagField) {
            const input = document.getElementById(flagField);
            if (input) {
                const nameNoExt = fileName.replace(/\.yml$/, '').replace(/\.yaml$/, '');
                input.value = nameNoExt;
            }
        }
    }

    // Setup auto-save
    const editor = document.getElementById(`code-editor-${section}`);
    if (state.editorTimer) {
        clearInterval(state.editorTimer);
    }
    editor.oninput = () => {
        document.getElementById(`save-indicator-${section}`).textContent = '✎ Editando...';
        if (state.saveTimer) clearTimeout(state.saveTimer);
        state.saveTimer = setTimeout(() => saveFile(section), SAVE_DELAY);
    };
}

async function saveFile(section) {
    const state = fileState[section];
    if (!state.currentFile) return;

    const content = document.getElementById(`code-editor-${section}`).value;
    const data = await apiPost('/api/files/save', {
        section,
        path: state.currentFile,
        content,
    });

    const indicator = document.getElementById(`save-indicator-${section}`);
    if (data.ok) {
        indicator.textContent = '✔ Salvo';
    } else {
        indicator.textContent = '✗ Erro ao salvar';
        showError(`Erro ao salvar: ${data.error}`);
    }
}

// ── Create Folder ──────────────────────────────────────────────────────
async function createFolder(section) {
    const input = document.getElementById(`new-folder-${section}`);
    const name = input.value.trim();
    if (!name) {
        showError('Digite um nome para a pasta');
        return;
    }
    const state = fileState[section];
    const path = state.pwd ? `${state.pwd}/${name}` : name;

    const data = await apiPost('/api/files/mkdir', { section, path });
    if (data.ok) {
        showSuccess(`Pasta "${name}" criada`);
        input.value = '';
        loadFileList(section);
    } else {
        showError(`Erro ao criar pasta: ${data.error}`);
    }
}

// ── Create Dockerfile ──────────────────────────────────────────────────
async function createDockerfile(section) {
    const input = document.getElementById(`new-file-${section}`);
    let name = input.value.trim();
    if (!name) name = 'Dockerfile';
    // Don't add extension for Dockerfile
    const state = fileState[section];
    const path = state.pwd ? `${state.pwd}/${name}` : name;

    const data = await apiPost('/api/files/create', {
        section,
        path,
        template: 'dockerfile',
    });
    if (data.ok) {
        showSuccess(`"${name}" criado`);
        input.value = '';
        loadFileList(section);
        selectFile(section, name);
    } else {
        showError(`Erro ao criar: ${data.error}`);
    }
}

// ── Create Compose File ────────────────────────────────────────────────
async function createComposeFile() {
    const input = document.getElementById('new-file-compose');
    let name = input.value.trim();
    if (!name) name = 'docker-compose';
    if (!name.endsWith('.yml')) name += '.yml';

    const state = fileState.compose;
    const path = state.pwd ? `${state.pwd}/${name}` : name;

    const data = await apiPost('/api/files/create', {
        section: 'compose',
        path,
        template: 'compose',
    });
    if (data.ok) {
        showSuccess(`"${name}" criado`);
        input.value = '';
        loadFileList('compose');
        selectFile('compose', name);
    } else {
        showError(`Erro ao criar: ${data.error}`);
    }
}

// ── Create Swarm File ──────────────────────────────────────────────────
async function createSwarmFile() {
    const input = document.getElementById('new-file-swarm');
    let name = input.value.trim();
    if (!name) name = 'stack';
    if (!name.endsWith('.yml')) name += '.yml';

    const state = fileState.swarm;
    const path = state.pwd ? `${state.pwd}/${name}` : name;

    const data = await apiPost('/api/files/create', {
        section: 'swarm',
        path,
        template: 'swarm',
    });
    if (data.ok) {
        showSuccess(`"${name}" criado`);
        input.value = '';
        loadFileList('swarm');
        selectFile('swarm', name);
    } else {
        showError(`Erro ao criar: ${data.error}`);
    }
}

// ── Build (DockerFile section) ─────────────────────────────────────────
async function buildDockerfile() {
    const state = fileState.dockerfile;
    const tag = document.getElementById('tag-dockerfile').value.trim();
    const flagT = document.getElementById('flag-t-dockerfile').checked;
    const flagF = document.getElementById('flag-f-dockerfile').checked;
    let dockerfile = document.getElementById('dockerfile-path-dockerfile').value.trim();

    // If -f flag is checked but empty, use the current selected file
    if (flagF && !dockerfile && state.currentFile) {
        dockerfile = state.currentFile;
    }

    const workdir = state.pwd;

    const logEl = document.getElementById('build-log-dockerfile');
    const outputEl = document.getElementById('log-output-dockerfile');
    logEl.style.display = 'block';
    outputEl.textContent = '⤴ Iniciando build...\n';

    // Register socket listener for build output
    if (typeof socket !== 'undefined') {
        socket.off('build:output');
        socket.on('build:output', (data) => {
            if (data.line) {
                outputEl.textContent += data.line + '\n';
                outputEl.scrollTop = outputEl.scrollHeight;
            }
            if (data.done) {
                if (data.exit_code === 0) {
                    outputEl.textContent += '\n✓ Build concluído com sucesso!\n';
                } else {
                    outputEl.textContent += `\n✗ Build falhou (exit code: ${data.exit_code})\n`;
                }
            }
        });

        // Start build via Socket.IO
        socket.emit('build:start', {
            section: 'dockerfile',
            workdir,
            tag: flagT ? tag : '',
            dockerfile: flagF ? dockerfile : '',
        });
    } else {
        outputEl.textContent += '\n✗ Socket.IO não conectado\n';
    }
}

// ── Compose Up ─────────────────────────────────────────────────────────
async function composeUp() {
    const state = fileState.compose;
    if (!state.currentFile) {
        showError('Selecione um arquivo Compose primeiro');
        return;
    }

    const flags = {
        d: document.getElementById('flag-d-compose').checked,
        build: document.getElementById('flag-build-compose').checked,
        force_recreate: document.getElementById('flag-force-recreate-compose').checked,
    };

    const logEl = document.getElementById('log-compose');
    const outputEl = document.getElementById('log-output-compose');
    logEl.style.display = 'block';
    outputEl.textContent = '▲ Iniciando compose up...\n';

    if (typeof socket !== 'undefined') {
        socket.off('compose:output');
        socket.on('compose:output', (data) => {
            if (data.line) {
                outputEl.textContent += data.line + '\n';
                outputEl.scrollTop = outputEl.scrollHeight;
            }
            if (data.done) {
                if (data.exit_code === 0) {
                    outputEl.textContent += '\n✓ Compose up concluído!\n';
                } else {
                    outputEl.textContent += `\n✗ Compose up falhou (exit code: ${data.exit_code})\n`;
                }
            }
        });

        socket.emit('compose:up', { file: state.currentFile, flags });
    } else {
        outputEl.textContent += '\n✗ Socket.IO não conectado\n';
    }
}

// ── Compose Down ───────────────────────────────────────────────────────
async function composeDown() {
    const state = fileState.compose;
    if (!state.currentFile) {
        showError('Selecione um arquivo Compose primeiro');
        return;
    }

    const logEl = document.getElementById('log-compose');
    const outputEl = document.getElementById('log-output-compose');
    logEl.style.display = 'block';
    outputEl.textContent = '▼ Iniciando compose down...\n';

    if (typeof socket !== 'undefined') {
        socket.off('compose:output');
        socket.on('compose:output', (data) => {
            if (data.line) {
                outputEl.textContent += data.line + '\n';
                outputEl.scrollTop = outputEl.scrollHeight;
            }
            if (data.done) {
                if (data.exit_code === 0) {
                    outputEl.textContent += '\n✓ Compose down concluído!\n';
                } else {
                    outputEl.textContent += `\n✗ Compose down falhou (exit code: ${data.exit_code})\n`;
                }
            }
        });

        socket.emit('compose:down', { file: state.currentFile });
    } else {
        outputEl.textContent += '\n✗ Socket.IO não conectado\n';
    }
}

// ── Swarm Init ─────────────────────────────────────────────────────────
async function swarmInit() {
    const resultEl = document.getElementById('swarm-init-result');
    resultEl.textContent = 'Inicializando swarm...';

    const data = await apiPost('/api/docker/swarm-init', {});
    if (data.ok) {
        resultEl.textContent = `✓ Swarm initialized:\n${data.output}`;
        showSuccess('Swarm inicializado');
    } else {
        resultEl.textContent = `✗ ${data.error}`;
        showError(data.error);
    }
    refreshSwarmServices();
}

// ── Swarm Services ─────────────────────────────────────────────────────
let allSwarmServices = [];

async function refreshSwarmServices() {
    const data = await apiGet('/api/docker/services');
    const el = document.getElementById('swarm-services');
    if (!data.ok) {
        el.innerHTML = `<div class="muted">Erro: ${data.error}</div>`;
        return;
    }
    const lines = data.output ? data.output.split('\n').filter(Boolean) : [];
    allSwarmServices = lines.map(l => {
        try { return JSON.parse(l); } catch { return null; }
    }).filter(Boolean);

    const rows = allSwarmServices.map(s => [
        truncate(s.ID || '-', 14),
        s.Name || '-',
        s.Mode || '-',
        s.Replicas || '-',
        s.Image || '-',
        s.Ports || '-',
    ]);

    el.innerHTML = renderTable(
        ['ID', 'NAME', 'MODE', 'REPLICAS', 'IMAGE', 'PORTS'],
        rows
    );

    // Also refresh service ps
    refreshServicePs();
}

async function refreshServicePs() {
    const el = document.getElementById('swarm-service-ps');
    if (allSwarmServices.length === 0) {
        el.innerHTML = '<div class="muted">Nenhum serviço encontrado</div>';
        return;
    }

    let allTasks = [];
    for (const svc of allSwarmServices) {
        const name = svc.Name || '';
        if (!name) continue;
        const data = await apiGet(`/api/docker/service-ps?service=${encodeURIComponent(name)}`);
        if (data.ok && data.output) {
            const lines = data.output.split('\n').filter(Boolean);
            for (const l of lines) {
                try {
                    const task = JSON.parse(l);
                    task.ServiceName = name;
                    allTasks.push(task);
                } catch { /* skip */ }
            }
        }
    }

    const rows = allTasks.map(t => [
        t.ServiceName || '-',
        truncate(t.ID || '-', 14),
        truncate(t.Image || '-', 20),
        t.DesiredState || '-',
        t.CurrentState || '-',
        t.Node || '-',
    ]);

    el.innerHTML = renderTable(
        ['SERVIÇO', 'TASK ID', 'IMAGE', 'DESIRED', 'CURRENT', 'NODE'],
        rows
    );
}

// ── Stack Services ─────────────────────────────────────────────────────
async function refreshStackServices() {
    const name = document.getElementById('stack-name-input').value.trim();
    if (!name) {
        showError('Digite o nome do stack');
        return;
    }
    const data = await apiGet(`/api/docker/stack-services?name=${encodeURIComponent(name)}`);
    const el = document.getElementById('swarm-stack-services');
    if (!data.ok) {
        el.innerHTML = `<div class="muted">Erro: ${data.error}</div>`;
        return;
    }
    const lines = data.output ? data.output.split('\n').filter(Boolean) : [];
    const services = lines.map(l => {
        try { return JSON.parse(l); } catch { return null; }
    }).filter(Boolean);

    const rows = services.map(s => [
        truncate(s.ID || '-', 14),
        s.Name || '-',
        s.Mode || '-',
        s.Replicas || '-',
        s.Image || '-',
        s.Ports || '-',
    ]);

    el.innerHTML = rows.length > 0
        ? renderTable(['ID', 'NAME', 'MODE', 'REPLICAS', 'IMAGE', 'PORTS'], rows)
        : '<div class="muted">Nenhum serviço encontrado para este stack</div>';
}

// ── Swarm Deploy ───────────────────────────────────────────────────────
async function swarmDeploy() {
    const state = fileState.swarm;
    const flagC = document.getElementById('flag-c-swarm').checked;
    let fileName = document.getElementById('compose-file-swarm').value.trim();
    const stackName = document.getElementById('stack-name-deploy').value.trim();

    if (!stackName) {
        showError('Informe o nome do stack');
        return;
    }

    // If flag checked but empty, use current file
    if (flagC && !fileName && state.currentFile) {
        fileName = state.currentFile;
    }

    if (!fileName) {
        showError('Informe o arquivo compose ou selecione um');
        return;
    }

    // Ensure .yml extension if it came from the input (not from currentFile which already has it)
    if (!fileName.endsWith('.yml') && !fileName.endsWith('.yaml')) {
        fileName += '.yml';
    }

    const logEl = document.getElementById('log-swarm');
    const outputEl = document.getElementById('log-output-swarm');
    logEl.style.display = 'block';
    outputEl.textContent = '⤴ Iniciando deploy...\n';

    if (typeof socket !== 'undefined') {
        socket.off('deploy:output');
        socket.on('deploy:output', (data) => {
            if (data.line) {
                outputEl.textContent += data.line + '\n';
                outputEl.scrollTop = outputEl.scrollHeight;
            }
            if (data.done) {
                if (data.exit_code === 0) {
                    outputEl.textContent += '\n✓ Deploy concluído!\n';
                } else {
                    outputEl.textContent += `\n✗ Deploy falhou (exit code: ${data.exit_code})\n`;
                }
            }
        });

        socket.emit('deploy:start', {
            file: fileName,
            stack_name: stackName,
        });
    } else {
        outputEl.textContent += '\n✗ Socket.IO não conectado\n';
    }
}


// ── Delete Entry (-rm) ─────────────────────────────────────────────────
function toggleRmMode(section) {
    const listEl = document.getElementById(`file-list-${section}`);
    const isRm = document.getElementById(`rm-mode-${section}`).checked;
    listEl.classList.toggle('rm-active', isRm);
}

async function deleteEntry(section, name) {
    const state = fileState[section];
    const fullPath = state.pwd ? `${state.pwd}/${name}` : name;
    const isDir = event?.target?.closest('.file-item')?.classList?.contains('dir') ?? false;

    const msg = isDir
        ? `Excluir pasta "${name}" e todo seu conteúdo?`
        : `Excluir arquivo "${name}"?`;
    if (!confirm(`⊘ ${msg}`)) return;

    const data = await apiPost('/api/files/remove', {
        section,
        path: fullPath,
        recursive: isDir,
    });

    if (data.ok) {
        showSuccess(`"${name}" removido`);
        // If the deleted file was open in editor, close it
        if (state.currentFile === fullPath) {
            state.currentFile = null;
            const editorEl = document.getElementById(`editor-${section}`);
            if (editorEl) editorEl.style.display = 'none';
        }
        loadFileList(section);
    } else {
        showError(`Erro ao remover: ${data.error}`);
    }
}

// ── Event delegation for file-item removal ─────────────────────────────
document.addEventListener('click', async (e) => {
    const deleteBtn = e.target.closest('.file-delete-btn');
    if (!deleteBtn) return;
    e.stopPropagation();
    const section = deleteBtn.dataset.section;
    const name = deleteBtn.dataset.name;
    const isDir = deleteBtn.dataset.isdir === 'true';
    const state = fileState[section];
    const fullPath = state.pwd ? `${state.pwd}/${name}` : name;

    const msg = isDir
        ? `Excluir pasta "${name}" e todo seu conteúdo?`
        : `Excluir arquivo "${name}"?`;
    if (!confirm(`⊘ ${msg}`)) return;

    const data = await apiPost('/api/files/remove', {
        section,
        path: fullPath,
        recursive: isDir,
    });

    if (data.ok) {
        showSuccess(`"${name}" removido`);
        if (state.currentFile === fullPath) {
            state.currentFile = null;
            const editorEl = document.getElementById(`editor-${section}`);
            if (editorEl) editorEl.style.display = 'none';
        }
        loadFileList(section);
    } else {
        showError(`Erro ao remover: ${data.error}`);
    }
});

// ── Event delegation for rm-mode click on file items ───────────────────
document.addEventListener('click', (e) => {
    const item = e.target.closest('.file-item');
    if (!item) return;
    if (e.target.closest('.file-delete-btn')) return; // handled above

    const listEl = item.closest('.file-list');
    if (!listEl) return;

    // Extract section from list id: file-list-{section}
    const section = listEl.id.replace('file-list-', '');
    if (!section) return;

    const isRm = document.getElementById(`rm-mode-${section}`)?.checked;
    if (!isRm) return; // normal click, let the onclick handle it

    // rm-mode: delete instead of open/navigate
    e.preventDefault();
    e.stopPropagation();

    const name = item.dataset.name || item.textContent.trim();
    const isDir = item.classList.contains('dir');
    const state = fileState[section];
    const fullPath = state.pwd ? `${state.pwd}/${name}` : name;

    const msg = isDir
        ? `Excluir pasta "${name}" e todo seu conteúdo?`
        : `Excluir arquivo "${name}"?`;
    if (!confirm(`⊘ ${msg}`)) return;

    apiPost('/api/files/remove', {
        section,
        path: fullPath,
        recursive: isDir,
    }).then(data => {
        if (data.ok) {
            showSuccess(`"${name}" removido`);
            if (state.currentFile === fullPath) {
                state.currentFile = null;
                const editorEl = document.getElementById(`editor-${section}`);
                if (editorEl) editorEl.style.display = 'none';
            }
            loadFileList(section);
        } else {
            showError(`Erro ao remover: ${data.error}`);
        }
    });
});
