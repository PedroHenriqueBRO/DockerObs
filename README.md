<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/status-active-7e22ce?style=for-the-badge&logo=docker&logoColor=white">
  <img alt="DockerObs" src="https://img.shields.io/badge/status-active-1d4ed8?style=for-the-badge&logo=docker&logoColor=white">
</picture>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/version-v1.4-9333ea?style=for-the-badge">
  <img alt="v1.4" src="https://img.shields.io/badge/version-v1.4-2563eb?style=for-the-badge">
</picture>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/license-MIT-7e22ce?style=for-the-badge">
  <img alt="MIT" src="https://img.shields.io/badge/license-MIT-222222?style=for-the-badge">
</picture>

<h1 align="center">
  <img src="https://img.shields.io/badge/🐳-DockerObs-7e22ce?style=flat-square&labelColor=050508" height="40">
</h1>

<p align="center">
  <strong>Monitoramento e Gerenciamento Docker</strong> direto do navegador —<br>
  com React, TypeScript, tempo real e tema roxo/escuro.
</p>

<p align="center">
  <b>Auditoria:</b> <a href="https://github.com/PedroHenriqueBRO">Pedro Reis</a>
</p>

---

## Motivação

Gerenciar containers Docker via terminal é prático para quem vive no shell, mas nem sempre é a melhor experiência — especialmente quando você precisa:

- Acompanhar **múltiplos recursos ao mesmo tempo** (containers, imagens, volumes, redes)
- **Editar e buildar Dockerfiles** sem sair do navegador
- Gerenciar **Compose e Swarm stacks** com poucos cliques
- Ver **stats ao vivo** dos containers sem digitar `docker stats --no-stream` toda hora

O DockerObs nasceu para preencher essa lacuna: uma interface web bonita, responsiva e prática que expõe as operações mais comuns do Docker sem abrir mão da potência da CLI.

---

## O Que Mudou — v1.0 → v1.1 → v1.2 → v1.3 → v1.4

### v1.4 (09/06/2026) — Ajustes na página Swarm

| Aspecto | v1.3 | v1.4 |
|---|---|---|
| **Página Swarm** | Layout sem scroll; observabilidade e file manager competiam por espaço | Observabilidade com `max-height: 50vh` e scroll interno; file manager ocupa o restante com `flex: 1` |
| **Build log** | Log permanecia na tela após conclusão | Auto-limpa 3s após `done: true` |
| **Build context** | `workdir` vazio (raiz `DockerFiles/`) | Diretório do arquivo atual extraído do `filePath` |
| **Flag -f** | Presente (checkbox + input no build) | Removida (Dockerfile é encontrado automaticamente no contexto) |
| **Footer** | GitHub + **v1.3** + **09/06/2026** | GitHub + **v1.4** + **09/06/2026** |

### v1.3 (09/06/2026) — Ajustes de UI e localização

| Aspecto | v1.2 | v1.3 |
|---|---|---|
| **Botão Stop** | "Parar" (português) | "Stop" (inglês, consistente com Start/Inspect) |
| **Botão Remove** | "Remover" (português) | "Remove" (inglês) |
| **Build log** | `max-height: 240px` fixo | `max-height: 60vh` com scroll (adaptável à viewport) |
| **Logo** | Forma geométrica abstrata | **Baleia Docker estilizada** com conteineres no dorso |
| **Footer** | GitHub + **v1.3** + **09/06/2026** | GitHub + **v1.4** + **09/06/2026** |

### v1.2 (09/06/2026) — Correções de conetividade do Socket.IO

| Aspecto | v1.1 | v1.2 |
|---|---|---|
| **Socket compartilhado** | ❌ — Contexto sem provider (`useSocketContext` crashava) | ✅ — `SocketProvider` envolve a app corretamente |
| **Stats worker** | `threading.Thread` nativo (fora do eventlet hub) | `socketio.start_background_task` (green thread no hub) |
| **Inicialização** | No módulo (antes do hub eventlet estar ativo) | No primeiro `socket.on('connect')` |
| **Emissão stats** | `socketio.emit(to=sid)` — SIDs obsoletos descartavam eventos | Broadcast (`socketio.emit()` sem `to=`) |
| **subscribeStats** | Função recriada a cada render (ciclo infinito) | `useCallback` estabiliza referência |
| **Tratamento de erros** | Nenhum — thread morria silenciosamente | `try/except` com `log.exception()` |
| **Logging** | Sem logging | Logs estruturados (`🐳 INFO: stats: 2 containers, 1 clientes`) |
| **Estado vazio** | "Aguardando dados de stats..." | "Carregando..." (mais enxuto) |
| **Footer** | GitHub + **v1.3** + **09/06/2026** | GitHub + **v1.4** + **09/06/2026** |

### v1.1 (09/06/2026) — React + TypeScript

| Aspecto | v1.0 (HTML/JS puro) | v1.1 (React + TypeScript) |
|---|---|---|
| **Framework** | HTML + CSS + JS vanilla | React 18 + TypeScript + Vite |
| **Roteamento** | Hash manual (`location.hash`) | React Router DOM (`<HashRouter>`) |
| **Ícones** | Unicode (`◈ ▣ ⧉ ↻ ▸`) | Lucide React + MUI Icons + SVG Docker |
| **CSS** | 1 arquivo (1215 linhas) | CSS Modules + design system centralizado |
| **Sombras** | Básicas | Sombras em camadas (rim + glow + card) |
| **Animações** | Só fadeIn | fadeIn, slideIn, pulse, toast, modal scale |
| **Build** | Apenas Flask | Vite (chunks otimizados, ~82 kB gzip) |
| **Footer** | Só link GitHub | GitHub + **v1.4** + **09/06/2026** |
| **Cores** | Azul Docker escuro | Roxo/escuro com gradientes |
| **Fontes** | Inter + JetBrains Mono | Inter + JetBrains Mono (Google Fonts) |
| **Sirve Frontend React** | ❌ — servia `templates/index.html` (vanilla) | ✅ — `send_from_directory` aponta para `frontend/dist/` |
| **Import eventlet** | `monkey_patch()` depois do Flask | `monkey_patch()` antes do Flask (corrige crash na subida) |
| **Porta padrão** | 8080 | 5050 |
| **Dockerfile** | Camada única (pip + npm build junto) | Multi-camada com cache otimizado + Node.js 20 |

---

## Funcionalidades

### 🔍 Observabilidade Geral

| Card | Descrição |
|------|-----------|
| `docker ps` | Containers rodando com portas, ações de parar/inspect |
| `docker container ls -a` | Todos os containers (inclusive parados), start/stop/remove/inspect |
| `docker image ls` | Imagens com repositório, tag, ID e tamanho |
| `docker volume ls` | Volumes com driver e nome |
| `docker network ls` | Redes com ID, nome, driver e escopo |
| `docker container stats` | **Tempo real** via Socket.IO — CPU%, memória, I/O |

### 📝 Editor de Dockerfile

- Navegador de arquivos com criação de pastas e arquivos
- Editor com **auto-save** (1.5s de debounce)
- **Build** com flags `-t` (tag) e `-f` (Dockerfile path)
- **Streaming de logs** via WebSocket

### 🐙 Gerenciamento Compose

- Navegador e editor de arquivos `.yml`
- **Compose Up** com flags: `-d`, `--build`, `--force-recreate`
- **Compose Down** com streaming de logs

### 🌐 Gerenciamento Swarm

- **Swarm Init** com um clique
- `docker service ls` e `docker service ps`
- **Stack deploy** com `-c` e nome do stack
- Busca de `docker stack services`
- Navegador e editor de arquivos Swarm

### 🎨 Design

- Tema **roxo/escuro** com gradientes e box shadows em camadas
- **Glassmorphism** nos cards (backdrop-filter + blur)
- **Animações suaves** em transições de página, modais e toasts
- **Responsivo**: desktop (2 colunas), tablet (1 coluna), mobile (sidebar collapsada)
- **Ícones Docker** customizados em SVG com gradientes
- Badges coloridos para status (running=verde, exited=vermelho, paused=amarelo)

---

## Como Usar

### Pré-requisitos

- Docker Engine rodando (`docker` no PATH)
- Python 3.12+ e pip

### Local (produção)

```bash
./start.sh
```

Acesse: **http://localhost:5050**

O script cuida de tudo — venv, pip, build do frontend e servidor.

### Desenvolvimento (hot-reload)

```bash
# Terminal 1 — Backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py

# Terminal 2 — Frontend com hot reload
cd frontend && npm install
npm run dev
```

Acesse: **http://localhost:5173** — Vite faz proxy automático para o Flask.

### Docker

```bash
docker compose up --build
```

Acesse: **http://localhost:5050**

---

## Estrutura do Projeto

```
dockerobs/
├── app.py                   # Flask + Socket.IO (API REST + WebSocket)
├── requirements.txt         # Dependências Python
├── dockerfile               # Imagem Docker (multi-camada com cache)
├── compose.yml              # Docker Compose
├── start.sh                 # Script único de inicialização
├── docs/                    # Documentação por seção
└── frontend/                # React + TypeScript + Vite
    ├── package.json
    ├── vite.config.ts       # Proxy para Flask na 5050
    └── src/
        ├── main.tsx         # Entry point
        ├── App.tsx          # HashRouter + transições
        ├── theme.ts         # Design system tokens
        ├── types/docker.ts  # Tipos TypeScript
        ├── services/api.ts  # Cliente HTTP
        ├── hooks/           # useSocket, useAutoRefresh, useModal
        ├── context/         # SocketContext provider
        ├── components/
        │   ├── Layout/      # Sidebar + Footer
        │   ├── Shared/      # Modal, Toast, Badge, Spinner
        │   ├── Icons/       # SVG Docker icons
        │   ├── DockerFile/  # FileBrowser, FileEditor
        │   └── Observabilidade/ # Card, Table, Actions
        ├── pages/           # 4 páginas do app
        ├── styles/          # CSS globais + animações
        └── utils/           # Formatters, constantes
```

---

## Stack Tecnológica

| Camada | v1.0 | v1.1 | v1.2 | v1.3 |
|--------|------|------|------|------|
| **Backend** | Python + Flask + Socket.IO | Python + Flask + Socket.IO | Python + Flask + Socket.IO | Python + Flask + Socket.IO |
| **Frontend** | HTML + CSS + JS vanilla | **React 18 + TypeScript + Vite** | **React 18 + TypeScript + Vite** | **React 18 + TypeScript + Vite** |
| **Ícones** | Unicode | **Lucide React + MUI Icons + SVG Docker** | Lucide React + MUI Icons + SVG Docker | **Baleia Docker SVG** (logo) |
| **Roteamento** | `location.hash` | **React Router DOM** | React Router DOM | React Router DOM |
| **Build** | Nenhum | **Vite** (chunks vendor/icons/socket) | Vite (chunks vendor/icons/socket) | Vite (chunks vendor/icons/socket) |
| **Socket** | Socket.IO individual por página | Socket.IO individual por página | **Socket único compartilhado via Context** | Socket único compartilhado via Context |
| **Stats** | `threading.Thread` | `threading.Thread` | **Green thread eventlet + broadcast** | Green thread eventlet + broadcast |
| **Build log** | — | — | `max-height: 240px` | **`max-height: 60vh`** com scroll |
| **Tempo Real** | Socket.IO | Socket.IO |
| **Containerização** | Docker (ubuntu:20.04) | Docker (ubuntu:20.04 + **Node.js 20**) |

### Bundles (v1.4)

| Chunk | Tamanho (gzip) | Conteúdo |
|-------|---------------|----------|
| `vendor-*.js` | 53.5 kB | React, ReactDOM, Router |
| `icons-*.js` | 3.0 kB | Lucide, MUI Icons |
| `socket-*.js` | 13.0 kB | Socket.IO client |
| `index-*.js` | 8.2 kB | Código da aplicação |
| `index-*.css` | 4.5 kB | Estilos |
| **Total** | **~82 kB** | |

---

## Licença

MIT © [Pedro Reis](https://github.com/PedroHenriqueBRO)

---

> Feito com 🐳 e ☕ por Pedro Reis
