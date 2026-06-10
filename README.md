<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/status-active-7e22ce?style=for-the-badge&logo=docker&logoColor=white">
  <img alt="DockerObs" src="https://img.shields.io/badge/status-active-1d4ed8?style=for-the-badge&logo=docker&logoColor=white">
</picture>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/version-v1.8.0-9333ea?style=for-the-badge">
  <img alt="v1.8.0" src="https://img.shields.io/badge/version-v1.8.0-2563eb?style=for-the-badge">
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
  com React, TypeScript, tempo real, terminal interativo e tema roxo/escuro.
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
- **Executar comandos interativos** dentro de containers com terminal bash real
- Monitorar **processos do host** (htop) lado a lado com os containers

O DockerObs nasceu para preencher essa lacuna: uma interface web bonita, responsiva e prática que expõe as operações mais comuns do Docker sem abrir mão da potência da CLI — agora com terminal embutido.

---

## O Que Mudou — v1.0 → v1.8

### v1.8 (09/06/2026) — DockerExec: Terminal Interativo

| Aspecto | v1.7 | v1.8 |
|---|---|---|
| **DockerExec** | ❌ — Não existia | ✅ — Nova seção com terminal bash interativo |
| **Execução bash** | ❌ | `docker exec -it` com **PTY real** (pseudo-terminal Linux) |
| **Prompt** | ❌ | Prompt real do container (`root@id:/path#`) via TTY |
| **Input** | ❌ | Input integrado na área de scroll do terminal |
| **Comandos únicos** | ❌ | Botão de comando com caixa de texto inline |
| **Fallback bash→sh** | ❌ | Automático se bash não estiver disponível |
| **`clear`** | ❌ | Suporte local (limpa histórico sem enviar ao container) |
| **`TERM`** | ❌ | `TERM=xterm-256color` configurado |
| **Strip ANSI** | ❌ | OSC sequences (título de janela) + CSI removidos |
| **Sidebar** | 5 itens | 6 itens (+ Docker Exec) |
| **Footer** | v1.7 + 09/06/2026 | **v1.8.0** + 09/06/2026 |

### v1.7 (09/06/2026) — Container Logs Estáveis

| Aspecto | v1.6 | v1.7 |
|---|---|---|
| **Container Logs** | Sem reinício de worker ao re-subscribir | Worker reiniciado para `--tail 100` fresco |
| **Cap de linhas** | Ilimitado (memória crescia) | 100 linhas (FIFO) no frontend |
| **Título da aba** | Nome longo | Apenas "🐳 DockerObs" |
| **Altura flex** | Layout quebrava com `<Routes>` | `max-height: 100%` nos painéis intermediários |

### v1.6 (09/06/2026) — Monitor HTOP

| Aspecto | v1.5 | v1.6 |
|---|---|---|
| **HTOP monitor** | ❌ — Não existia | ✅ — `top -b -n 1` a cada 2s via WebSocket |
| **Seção HTOP** | ❌ | Card na Observabilidade com output em tempo real |
| **Comando** | — | `top -b -n 1` (compatível com containers sem htop) |
| **Altura** | — | `max-height: 200px` com scroll, header fixo |

### v1.5 (09/06/2026) — Front-End Modernizado

| Aspecto | v1.4 | v1.5 |
|---|---|---|
| **CSS** | Arquivo único (1215 linhas) | **Tailwind CSS** + design system centralizado |
| **Estado global** | Local `useState` em cada página | **Zustand** → **Vanilla Store** (~~5 kB~~ → ~50 linhas) |
| **Sidebar** | Links estáticos | Gradiente roxo, ícones Lucide, pulse no ativo |
| **Footer** | Só link GitHub | GitHub + versão + data de build |
| **Build Docker** | Mono-camada | **Multi-camada** com `.dockerignore`, cache otimizado |
| **TypeScript** | `tsc -b` (falsos positivos no Docker) | **Só `vite build`** (sem typecheck separado) |
| **Node.js** | Node 20 | **Node 22** (compatibilidade ESM melhorada) |
| **Botões** | Ícone+texto desalinhados | **Flex row** com gap consistente |
| **GitHub link** | Duplicado (sidebar + footer) | Apenas no footer |

### v1.4 (09/06/2026) — Ajustes na página Swarm

| Aspecto | v1.3 | v1.4 |
|---|---|---|
| **Página Swarm** | Layout sem scroll; observabilidade e file manager competiam | Observabilidade com `max-height: 50vh` e scroll interno |
| **Build log** | Log permanecia na tela | Auto-limpa 3s após conclusão |
| **Build context** | `workdir` vazio (raiz `DockerFiles/`) | Diretório do arquivo atual |
| **Flag -f** | Presente (checkbox + input) | Removida (Dockerfile é encontrado automaticamente) |

### v1.3 (09/06/2026) — UI e Localização

Botões padronizados para inglês (Start/Stop/Remove/Inspect), build log com `max-height: 60vh`, logo da baleia Docker no lugar do ícone abstrato.

### v1.2 (09/06/2026) — Correções de Socket.IO

Socket único compartilhado via Context, stats em green thread eventlet, broadcast de eventos, `useCallback` para estabilizar referências.

### v1.1 (09/06/2026) — React + TypeScript

Migração completa de HTML/JS vanilla para React 18 + TypeScript + Vite + React Router DOM.

---

## Funcionalidades

### 🔍 Observabilidade Geral

| Card | Descrição |
|------|-----------|
| `docker ps` | Containers rodando com portas, ações de parar/inspect |
| `docker container ls -a` | Todos os containers, start/stop/remove/inspect |
| `docker image ls` | Imagens com repositório, tag, ID e tamanho |
| `docker volume ls` | Volumes com driver e nome |
| `docker network ls` | Redes com ID, nome, driver e escopo |
| `docker container stats` | **Tempo real** via Socket.IO — CPU%, memória, I/O |
| **HTOP Monitor** | `top -b -n 1` a cada 2s com output em tempo real |

### 📝 Editor de Dockerfile

- Navegador de arquivos com criação de pastas e arquivos
- Editor com **auto-save** (1.5s de debounce)
- **Build** com tag e streaming de logs via WebSocket
- Log com auto-limpeza 3s após conclusão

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

### 🖥️ Docker Exec — Terminal Interativo

| Funcionalidade | Descrição |
|---|---|
| **bash/sh interativo** | Abre terminal real com `docker exec -it` via **PTY Linux** |
| **Prompt real** | Mostra `root@container:/caminho# ` exatamente como no terminal |
| **Input integrado** | Campo de texto na última linha do terminal, sem prompt falso |
| **Comando único** | Caixa de texto inline para executar comandos avulsos |
| **`clear`** | Limpa o histórico local instantaneamente |
| **`exit`** | Encerra a sessão com marcador visual |
| **Fallback bash→sh** | Automático se bash não estiver instalado no container |
| **TERM** | `TERM=xterm-256color` configurado para compatibilidade |
| **Strip ANSI** | OSC (título de janela) e CSI (cores) removidos automaticamente |
| **Auto-scroll** | Rolagem automática ao receber novas linhas |

### 📋 Container Logs

- Streaming em tempo real com `docker logs --tail 100 -f`
- Cap de 100 linhas (FIFO) para evitar crescimento de memória
- Reinício automático do worker ao trocar de container

### 🎨 Design

- Tema **roxo/escuro** com gradientes e box shadows em camadas
- **Glassmorphism** nos cards (backdrop-filter + blur)
- **Animações suaves** em transições de página, modais e toasts
- **Responsivo**: desktop (2 colunas), tablet (1 coluna), mobile
- **Ícones Docker** customizados em SVG com gradientes
- Badges coloridos para status (running=verde, exited=vermelho, paused=amarelo)
- Fonte **Inter** (ui) + **JetBrains Mono** (terminal/logs)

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
├── compose.yml              # Docker Compose (tty: true, stdin_open: true)
├── start.sh                 # Script único de inicialização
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
        │   ├── Shared/      # Modal, Toast, Badge, Spinner, CommandPalette
        │   ├── Icons/       # SVG Docker icons
        │   ├── DockerFile/  # FileBrowser, FileEditor
        │   ├── DockerExec/  # ContainerExecList, ExecTerminal
        │   └── Observabilidade/ # DockerCard, DockerTable, StatsLiveCard,
        │                        # ActionButtons, HtopTerminal
        ├── pages/           # 6 páginas (Observabilidade, DockerFile, Compose,
        │                    #    Swarm, ContainerLogs, DockerExec)
        ├── store/           # Vanilla store (estado global)
        └── utils/           # Formatters, constantes
```

---

## Stack Tecnológica

| Camada | v1.0 | v1.1 | v1.4 | v1.5 | v1.8 |
|---|---|---|---|---|---|
| **Backend** | Flask + Socket.IO | Flask + Socket.IO | Flask + Socket.IO | Flask + Socket.IO | Flask + Socket.IO + **PTY** |
| **Frontend** | HTML + CSS + JS | **React 18 + TS + Vite** | React 18 + TS + Vite | **Tailwind CSS** | Tailwind CSS |
| **Estado** | DOM | `useState` | `useState` | **Vanilla Store** (~50 linhas) | Vanilla Store |
| **Ícones** | Unicode | **Lucide React + SVG** | **Baleia Docker** (logo) | Lucide + SVG | Lucide + SVG |
| **Roteamento** | `location.hash` | **React Router DOM** | React Router DOM | React Router DOM | React Router DOM |
| **Build** | Nenhum | **Vite** | Vite | Vite | Vite |
| **Socket** | Individual | Individual | **Compartilhado (Context)** | Compartilhado | Compartilhado |
| **Stats** | `threading.Thread` | `threading.Thread` | **Green thread eventlet** | Green thread | Green thread |
| **Container** | ubuntu:20.04 | **Multi-camada + Node 20** | Multi-camada | **Node 22 + .dockerignore** | Node 22 |
| **Terminal** | ❌ | ❌ | ❌ | ❌ | **PTY real + docker exec -it** |

### Bundles (v1.8)

| Chunk | Tamanho (gzip) | Conteúdo |
|-------|---------------|----------|
| `vendor-*.js` | ~53.5 kB | React, ReactDOM, Router |
| `icons-*.js` | ~4.0 kB | Lucide, SVG Docker |
| `socket-*.js` | ~13.0 kB | Socket.IO client |
| `index-*.js` | ~57.9 kB | Código da aplicação (com DockerExec) |
| `index-*.css` | ~7.8 kB | Estilos (Tailwind + custom) |
| **Total** | **~136 kB** | |

---

## Licença

MIT © [Pedro Reis](https://github.com/PedroHenriqueBRO)

---

> Feito com 🐳 e ☕ por Pedro Reis
