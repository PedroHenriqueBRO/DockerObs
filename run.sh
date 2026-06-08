#!/usr/bin/env bash
# DockerObs Launcher
# Auditoria: Pedro Reis · github.com/PedroHenriqueBRO

set -e

cd "$(dirname "$0")"

echo "🐳 DockerObs — Iniciando..."
echo "   Auditoria: Pedro Reis · github.com/PedroHenriqueBRO"

# Create venv if needed
if [ ! -d "venv" ]; then
    echo "   ➜ Criando ambiente virtual..."
    python3 -m venv venv
fi

source venv/bin/activate

echo "   ➜ Instalando dependências..."
pip install -q -r requirements.txt

echo "   ➜ Iniciando servidor em http://localhost:8080"
echo ""
exec python app.py
