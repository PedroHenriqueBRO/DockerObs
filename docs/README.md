# 🐳 DockerObs — Docker Monitoring & Management Web App

**Autoria: Pedro Reis · [github.com/PedroHenriqueBRO](https://github.com/PedroHenriqueBRO)**

---

DockerObs é uma aplicação web SPA **React + TypeScript** para monitorar e gerenciar recursos Docker diretamente do navegador. Interface com tema roxo/escuro, sidebar com gradientes, ícones Lucide + Material UI, animações fluidas e suporte em tempo real via Socket.IO.

## Pré-requisitos

- **Docker Engine** instalada e rodando (`docker` disponível no PATH)
- **Python 3.12+** e `pip`
- **Node.js 20+** e `npm` (necessário apenas para desenvolvimento local)
- Navegador moderno (Chrome, Firefox, Edge)

## Como Rodar

### Produção (apenas Python + Flask)

```bash
./start.sh
```

Acesse: **http://localhost:5050**

O `start.sh` faz tudo automaticamente:
1. Cria virtualenv se não existir
2. Instala dependências pip se necessário
3. Builda o frontend React se o `dist/` não existir
4. Inicia o servidor Flask

### Desenvolvimento (hot-reload)

```bash
# Terminal 1 — Backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py

# Terminal 2 — Frontend com hot reload
cd frontend && npm run dev
```

Acesse: **http://localhost:5173** (proxy automático para Flask na 5050)

### Docker

```bash
docker compose up --build
```

Acesse: **http://localhost:5050**

## Estrutura do Projeto

```
dockerobs/
├── app.py                    # Servidor Flask + Socket.IO
├── requirements.txt          # Dependências Python
├── dockerfile                # Dockerfile com Node.js + React build
├── compose.yml               # Docker Compose
├── start.sh                  # Script de inicialização unificado
├── frontend/                 # Frontend React + TypeScript
│   ├── package.json
│   ├── vite.config.ts
│   ├── index.html
│   └── src/
│       ├── main.tsx          # Entry point React 18
│       ├── App.tsx           # HashRouter + animações de transição
│       ├── theme.ts          # Design system (cores, sombras, fonts)
│       ├── types/docker.ts   # Tipos TypeScript
│       ├── services/api.ts   # API client
│       ├── hooks/            # useSocket, useAutoRefresh, useModal
│       ├── components/
│       │   ├── Layout/       # Sidebar, Footer
│       │   ├── Shared/       # Modal, Toast, Badge, Spinner
│       │   ├── Icons/        # Ícones Docker SVG customizados
│       │   ├── DockerFile/   # FileBrowser, FileEditor
│       │   └── Observabilidade/ # Card, Table, Actions
│       └── pages/
│           ├── ObservabilidadePage.tsx
│           ├── DockerFilePage.tsx
│           ├── ComposePage.tsx
│           ├── SwarmObservabilidadePage.tsx
│           └── SwarmFilesPage.tsx
├── docs/
│   ├── README.md             # Este arquivo
│   ├── SECAO1-OBSERVABILIDADE.md
│   ├── SECAO2-DOCKERFILE.md
│   ├── SECAO3-COMPOSE.md
│   └── SECAO4-SWARM.md
└── static/                   # Assets servidos pelo Flask
```

## Configuração

O diretório raiz para os arquivos Docker é configurável. Por padrão, é `~/DockerObsRoot/`. Para alterar:

```bash
curl -X POST http://localhost:5050/api/config \
  -H 'Content-Type: application/json' \
  -d '{"root_path": "/caminho/desejado"}'
```

As seguintes pastas são criadas automaticamente:

```
<root>/
├── DockerFiles/     # Seção DockerFile
├── DockerCompose/   # Seção DockerCompose
└── DockerSwarm/     # Seção DockerSwarm
```

## Funcionalidades por Seção

| Seção | Funcionalidades |
|-------|----------------|
| **Observabilidade Geral** | docker ps, container ls -a, image ls, volume ls, network ls, stats em tempo real, start/stop/remove/inspect |
| **DockerFile** | Navegador de arquivos, editor com auto-save, build com flags -t e -f, log streaming via Socket.IO |
| **DockerCompose** | Navegador de compose, editor, up/down com flags (-d, --build, --force-recreate) |
||| **DockerSwarm** | Dividido em 3 sub-seções:<br>**Observabilidade Swarm:** swarm init, leave, node ls (promote/demote), join-token, service ls (scale/update-image), service ps, **stack ls (lista completa com clique para ver services + remover)**<br>**Topologia Swarm:** grafo visual do cluster com nós, serviços, réplicas e redes overlay<br>**Swarm Files:** navegador swarm, editor com auto-save e Tab com **guias de indentação**, stack deploy |

## Stack Tecnológica

| Camada | Tecnologia |
|--------|-----------|
| **Backend** | Python 3, Flask, Flask-SocketIO, Eventlet |
| **Frontend** | React 18, TypeScript, Vite, React Router DOM |
| **Ícones** | Lucide React + Material UI Icons + SVGs customizados |
| **Tempo Real** | Socket.IO (container stats, build logs, deploy logs) |
| **Docker** | Docker Engine API via CLI (`docker ps`, `docker build`, etc.) |
| **Build** | Vite (prod: ~82 kB gzip, chunks otimizados) |

## Autoria

**Autoria: Pedro Reis · [github.com/PedroHenriqueBRO](https://github.com/PedroHenriqueBRO)** · Versão v2.10
