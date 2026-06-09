#!/usr/bin/env bash
# ────────────────────────────────────────────────────────────────────────────
# DockerObs — Start Script (local dev & Docker container)
# Auditoria: Pedro Reis · github.com/PedroHenriqueBRO
# Uso: ./start.sh
# ────────────────────────────────────────────────────────────────────────────

set -e

cd "$(dirname "$0")"

echo "🐳 DockerObs — Iniciando..."
echo "   Auditoria: Pedro Reis · github.com/PedroHenriqueBRO"
echo ""

# ── 1. Ambiente virtual (apenas se não existir) ──────────────────────────
if [ ! -d "venv" ]; then
    echo "   ➜ Criando ambiente virtual..."
    python3 -m venv venv
fi

source venv/bin/activate

# ── 2. Dependências pip (apenas se faltarem) ──────────────────────────────
if ! python3 -c "import flask" 2>/dev/null; then
    echo "   ➜ Instalando dependências Python..."
    pip install -q -r requirements.txt
fi

# ── 3. Frontend (build se a pasta dist não existir ou estiver vazia) ─────
if [ ! -f "frontend/dist/index.html" ]; then
    echo "   ➜ Instalando dependências Node e buildando frontend..."
    cd frontend
    npm ci --silent 2>/dev/null || npm install --silent
    npm run build --silent
    cd ..
fi

# ── 4. Iniciar servidor ──────────────────────────────────────────────────
echo "   ➜ Servidor disponível em http://localhost:5050"
echo ""

# Remove socket files from previous runs (avoid port conflicts)
rm -f /tmp/dockerobs.sock 2>/dev/null || true

exec python3 app.py
