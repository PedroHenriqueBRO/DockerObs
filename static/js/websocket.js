/* ═══════════════════════════════════════════════════════════════════════
   DockerObs — Socket.IO Client for Real-time Stats
   Pedrão: github.com/PedroHenriqueBRO
   ═══════════════════════════════════════════════════════════════════════ */

let socket = null;
let statsSubscribed = false;

function initSocket() {
    socket = io({
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
    });

    socket.on('connect', () => {
        updateConnectionStatus(true);
        // If observabilidade is active, subscribe
        const activeSection = document.querySelector('.section.active');
        if (activeSection && activeSection.id === 'section-observabilidade') {
            subscribeStats();
        }
    });

    socket.on('disconnect', () => {
        updateConnectionStatus(false);
        statsSubscribed = false;
    });

    socket.on('stats:update', (containers) => {
        if (typeof renderStats === 'function') {
            renderStats(containers);
        }
    });

    socket.on('connect_error', (err) => {
        console.warn('Socket.IO connection error:', err.message);
        updateConnectionStatus(false);
    });
}

function updateConnectionStatus(connected) {
    const statusEl = document.getElementById('connection-status');
    if (!statusEl) return;
    if (connected) {
        statusEl.innerHTML = '<span class="status-dot connected"></span> Conectado';
        statusEl.className = 'connection-status connected';
    } else {
        statusEl.innerHTML = '<span class="status-dot disconnected"></span> Desconectado';
        statusEl.className = 'connection-status disconnected';
    }
}

function subscribeStats() {
    if (socket && socket.connected && !statsSubscribed) {
        socket.emit('stats:subscribe');
        statsSubscribed = true;
    }
}

function unsubscribeStats() {
    if (socket && socket.connected && statsSubscribed) {
        socket.emit('stats:unsubscribe');
        statsSubscribed = false;
    }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', initSocket);
