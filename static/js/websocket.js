/* ═══════════════════════════════════════════════════════════════════════
   DockerObs — Socket.IO Client for Real-time Stats
   Auditoria: Pedro Reis · github.com/PedroHenriqueBRO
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
        console.log('🐳 Socket.IO connected');
        // If observabilidade is active, subscribe
        const activeSection = document.querySelector('.section.active');
        if (activeSection && activeSection.id === 'section-observabilidade') {
            subscribeStats();
        }
    });

    socket.on('disconnect', () => {
        console.log('Socket.IO disconnected');
        statsSubscribed = false;
    });

    socket.on('stats:update', (containers) => {
        if (typeof renderStats === 'function') {
            renderStats(containers);
        }
    });

    socket.on('connect_error', (err) => {
        console.warn('Socket.IO connection error:', err.message);
    });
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
