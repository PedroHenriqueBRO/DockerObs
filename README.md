<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/status-active-7e22ce?style=for-the-badge&logo=docker&logoColor=white">
  <img alt="DockerObs" src="https://img.shields.io/badge/status-active-1d4ed8?style=for-the-badge&logo=docker&logoColor=white">
</picture>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/version-v2.10-9333ea?style=for-the-badge">
  <img alt="v2.10" src="https://img.shields.io/badge/version-v2.10-2563eb?style=for-the-badge">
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
  com React, TypeScript, terminal xterm.js em tempo real e tema roxo/escuro.
</p>

<p align="center">
  <b>Autoria:</b> <a href="https://github.com/PedroHenriqueBRO">Pedro Reis</a>
</p>

---

## Motivação

Gerenciar containers Docker via terminal é prático para quem vive no shell, mas nem sempre é a melhor experiência — especialmente quando você precisa:

- Acompanhar **múltiplos recursos ao mesmo tempo** (containers, imagens, volumes, redes)
- **Editar e buildar Dockerfiles** sem sair do navegador
- Gerenciar **Compose e Swarm stacks** com poucos cliques
- Ver **stats ao vivo** dos containers sem digitar `docker stats --no-stream` toda hora
- **Executar comandos interativos** dentro de containers com terminal real (xterm.js)
- Monitorar **processos do host** (htop) lado a lado com os containers

O DockerObs nasceu para preencher essa lacuna: uma interface web bonita, responsiva e prática que expõe as operações mais comuns do Docker sem abrir mão da potência da CLI — agora com terminal embutido baseado em xterm.js.

---

## O Que Mudou — v1.0 → v2.10

### v2.10 (12/06/2026) — Correções na Topologia + Melhorias Visuais

| Aspecto | Antes | Agora |
|---------|-------|-------|
| **JSON.parse ao atualizar imagem** | Toast de erro "unexpected character" mesmo com update OK | Comando com `--detach` + `.catch()` silencioso nos refreshes |
| **Redes Overlay do Cluster** | "Nenhuma rede overlay detectada" quando serviço não explicitava networks | Busca também por `Endpoint.VirtualIPs` (redes reais com IP) |
| **Contagem de réplicas** | Mostrava tasks shutdown/desligadas (ex: 6 tasks, 3 running) | Filtra por `DesiredState` case-insensitive — mostra só réplicas ativas |
| **InspectModal azul** | Modal quebrava a tela: CSS vars erradas + hook `useCallback` após early return (violação regra dos hooks) | Hooks na ordem correta, CSS vars com prefixo `--color-*`, overlay mais suave (opacidade 0.5, sem blur) |
| **DockerExec "exit"** | Após digitar `exit` no terminal xterm, sessão continuava como ativa (isDone nunca atualizava). Na correção, handleClose referenciado antes da declaração const → tela azul (ReferenceError — temporal dead zone) | useCallback movidos antes dos useEffect. isDone reage a execRawData. Auto-close 3s depois volta ao estado inicial |
| **DockerBuild `-f`** | Opção `-f` com checkbox + input para caminho personalizado do Dockerfile | Removido: build sempre usa `Dockerfile` do diretório de contexto (pwd). UI simplificada (só `-t` e Context) |
| **Footer** | Exibia data fixa `14/06/2026` | Removeu data do footer — só versão |
| **Estilo da topologia real** | Lista simples com bolinhas e texto | **Cards retangulares** com fundo colorido e label `serviço:réplicas` em monospace — igual ao diagrama conceitual |
| **Routing Mesh overlay** | Linhas no final do SVG apenas | Linhas posicionadas **entre nós**, no mesmo estilo do diagrama de demonstração |
| **Versão** | v2.9 | **v2.10** |

### v2.8 (12/06/2026) — Visualizador de Topologia Swarm

| Aspecto | Antes | Agora |
|---------|-------|-------|
| **Sidebar DockerSwarm** | 2 sub-itens | **3 sub-itens**: Observabilidade Swarm + Topologia Swarm + Swarm Files |
| **Visualização do cluster** | Tabela `docker node ls` apenas | **Grafo visual** com nós, serviços e réplicas em cards expansíveis |
| **Redes Overlay** | Não visível | **Mapa de redes overlay** mostrando quais serviços compartilham cada rede |
| **Routing Mesh** | Não representado | **Diagrama SVG** explicativo com routing mesh e conectividade overlay |
| **Endpoint** | — | Novo `/api/docker/swarm-topology` com dados estruturados |
| **Páginas** | 8 páginas | **9 páginas** (nova SwarmTopologia) |
| **Versão** | v2.7 | **v2.8** |

### v2.7 (12/06/2026) — Filtro nos Container Logs

| Aspecto | Antes | Agora |
|---------|-------|-------|
| **Visualizar logs** | Lista bruta de 100 linhas | **Caixa de pesquisa** que filtra em tempo real — digite `ERROR`, `WARNING` ou qualquer termo |
| **Highlight** | Nenhum | Termo pesquisado destacado em **âmbar** nas linhas correspondentes |
| **Contagem** | `(100 linhas)` | `(4/100 linhas)` quando filtro ativo — mostra filtradas/total |
| **Estado vazio de filtro** | Lista vazia genérica | Mensagem: "Nenhuma linha contém 'X'" |
| **Limpar filtro** | Só recarregando | Botão **X** na barra de pesquisa ou tecla Escape |
| **Reset ao trocar** | Filtro permanecia | Filtro **resetado automaticamente** ao selecionar outro container |

### v2.6 (11/06/2026) — Seletor de Imagens com Aviso de Repositório

| Aspecto | Antes | Agora |
|---------|-------|-------|
| **Trocar imagem do service** | Input de texto livre | **Lista de imagens disponíveis** clicável + filtro por texto |
| **Imagem atual** | Não exibida | Exibida no modal: "Imagem atual: `teste:2.5`" |
| **Troca de repositório** | Sem aviso — risco de substituir imagem errada | **Banner vermelho** com `AlertTriangle` ao trocar de repositório (ex: `teste:2.5` → `redis:2.5`) |
| **Confirmação** | Direto | Dois cliques em caso de repositório diferente: 1º mostra aviso, 2º confirma |

### v2.5 (11/06/2026) — Inspect nas Tasks do Swarm

| Aspecto | Antes | Agora |
|---------|-------|-------|
| **docker service ps** | Tabela somente leitura | **Botão Inspect** por task — abre InspectModal com JSON formatado igual ao de containers/volumes |

### v2.4 (11/06/2026) — Stack List + ConfirmModal + Guias de Indentação

| Aspecto | Antes | Agora |
|---------|-------|-------|
| **Stack Services** | Input + botão Buscar por nome | **Lista completa** com `docker stack ls`, nome clicável → services, seta ← Voltar, botão Remove |
| **Remoção de service** | `confirm()` nativo do browser | **ConfirmModal** padronizado (ícone ⚠️, danger, loading) |
| **Remoção de arquivos** | `confirm()` nativo do browser | **ConfirmModal** padronizado (igual image remove) |
| **Editor de código** | Fundo escuro liso | **Guias de indentação** verticais roxas a cada 2 espaços |
| **Backend** | Sem endpoints de stack | Novos `/api/docker/stack-ls` e `/api/docker/stack-rm` |
| **Guias de indentação** | Linhas a cada 2ch — espaçamento grande e desalinhado | Linhas a cada **1ch** com `background-position` removido — espaçamento uniforme por caractere |
| **Layout FileBrowser** | Wrapper `.file-browser` perdida na refatoração — layout quebrado em 3 colunas | Restaurada wrapper — layout flex correto |
| **Remoção de imagem** | Por nome `repo:tag@digest` — falhava com `<none>` e formato inválido | Por **ID** da imagem — `docker image rm <id>`, sem burocracia de referência |
| **Path absoluto no FileBrowser** | Apenas path relativo (`/subdir`) | Path **absoluto completo** (`/root/DockerObsRoot/DockerSwarm/subdir`) — clicável para copiar |
| **Versão no Footer** | v2.2 (desatualizada) | **v2.4** — sincronizada com a documentação |
| **Build flags** | Apenas `-t` (tag) com input | `-t`, `-f` (Dockerfile path) + **Context** (caminho do contexto de build) — para Dockerfile em path diferente do contexto |

### v2.3 (11/06/2026) — Sub-seções Swarm + Tab no Editor

| Aspecto | Antes | Agora |
|---------|-------|-------|
| **Sidebar DockerSwarm** | Item flat único | **Expansível** com ▶/▼ — dois sub-itens: Observabilidade Swarm + Swarm Files |
| **Página Swarm** | Única página com observabilidade + files lado a lado | **Duas páginas dedicadas**: `/swarm/observabilidade` e `/swarm/files` |
| **Observabilidade Swarm** | Comprimida em `max-height: 40vh` | **Página cheia** sem limite de altura |
| **Swarm Files** | Metade da página Swarm | **Tela cheia** igual DockerFile/Compose |
| **Rota `/swarm`** | Renderiza SwarmPage única | **Redireciona** para `/swarm/observabilidade` |
| **Tab no editor** | Focava o próximo elemento HTML | **Insere 2 espaços** + Shift+Tab remove 2 espaços |
| **Sidebar** | 6 itens flat | 6 itens + **DockerSwarm expansível** (total 8 destinos navegáveis) |
| **Páginas** | 6 páginas | **8 páginas** (nova SwarmObservabilidade + SwarmFiles) |
| **Build/Compose/Deploy streaming** | Eventos ignorados — sem feedback | **Streaming em tempo real** via Socket.IO (backend processa `docker build`, `compose up/down`, `stack deploy`) |
| **Swarm Deploy path** | Usava `composeFile` (só nome, sem path) — quebrava em subdiretórios | Usa `filePath` (path relativo completo do FileBrowser) — funciona em qualquer subdiretório |
| **Painel Deploy Swarm** | Incluía checkbox `-c` e campo `composeFile` confusos e inoperantes | Apenas campo `stack name` — deploy sempre usa o arquivo aberto |

| Aspecto | v2.1 | v2.2 |
|---------|------|------|
| **Swarm Init result** | Texto inline ✓ | **Ícone CheckCircle/XCircle** + fade-out animado 4s |
| **Leave Swarm** | ❌ — Não existia | ✅ — Botão `Leave Swarm` com `LogOut` icon + **confirm modal** (alerta de perda de contexto) |
| **Remove Observabilidade** | `confirm()` nativo do browser | **ConfirmModal** reutilizável com ícone ⚠️ e botão danger |
| **Bordas FileBrowser/Editor** | `var(--border)` — alpha 0.12, quase invisível | `rgba(147,51,234,0.2)` — borda roxa visível |
| **Bordas "no-file-selected"** | Dashed alpha 0.12 | Dashed alpha 0.25 |
| **Footer** | v2.1 — sem Leave Swarm | **v2.2** — novo botão e 3 modais |
| **Versão** | v2.1 | **v2.2** |

### v2.1 (10/06/2026) — Swarm Actions + Service Actions

| Aspecto | v2.0 | v2.1 |
|---------|------|------|
| **Node ls** | Tabela somente leitura | **Promote/Demote** — botões por linha com ManagerStatus inteligente |
| **Worker/Manager Token** | ❌ — Não existia | ✅ — Botões que mostram `join-token` em modal |
| **Service LS** | Tabela somente leitura | **Nome clicável** → modal com scale + update-image |
| **Service scale** | ❌ | `docker service scale <service>=<N>` via toggle+input |
| **Service update-image** | ❌ | `docker service update --image <img> <service>` via toggle+input |
| **Modal Service** | ❌ | Novo `ServiceActionModal` com toggle slider, inputs, confirm |
| **Versão** | v2.0 | **v2.1** |

### v2.0 (09/06/2026) — Terminal xterm.js

| Aspecto | v1.8 | v2.0 |
|---|---|---|
| **Terminal** | Div de texto com strip ANSI manual | **xterm.js** — rendering ANSI nativo (cores, bold, cursor) |
| **Input** | `<input>` field no final da div | `term.onData` → WebSocket → PTY (cada tecla em tempo real) |
| **Keystrokes** | Só Enter enviava comando | **Toda tecla** (Tab, Ctrl+C, setas, Backspace) |
| **Cursor** | `caret-emerald-400` CSS | **Cursor xterm** (barra verde piscante) |
| **Scroll** | Div com `overflow-y` | **Viewport nativa** xterm.js com scrollbar personalizada |
| **Resize** | Estático | **FitAddon + ResizeObserver** (automático) |
| **Seleção** | Texto simples | **Seleção + colagem** nativa |
| **Cores ANSI** | Strip (removidas) | **Preservadas** — `ls --color`, highlights, etc. |
| **Protocolo** | `{line, done}` (split por `\n`) | `{data, done}` (chunks raw do PTY) |
| **Dependências** | — | `@xterm/xterm` + `@xterm/addon-fit` |
| **Bundle index** | ~187 kB (57.9 kB gzip) | **~525 kB** (144 kB gzip — inclui xterm.js) |
| **Versão** | v1.8.0 | **v2.0** |

### v1.8 (09/06/2026) — DockerExec: Terminal Interativo (PTY)

| Aspecto | v1.7 | v1.8 |
|---|---|---|
| **DockerExec** | ❌ — Não existia | ✅ — Nova seção na sidebar |
| **Execução bash** | ❌ | `docker exec -it` com **PTY real Linux** (`pty.openpty()`) |
| **Prompt** | ❌ | Prompt real do container via TTY |
| **Fallback bash→sh** | ❌ | Automático |
| **`TERM`** | ❌ | `TERM=xterm-256color` |
| **Sidebar** | 5 itens | 6 itens |

### v1.7 (09/06/2026) — Container Logs Estáveis

| Aspecto | v1.6 | v1.7 |
|---|---|---|
| **Container Logs** | Worker não reiniciava | Worker reinicia com `--tail 100` fresco |
| **Cap de linhas** | Ilimitado | 100 linhas FIFO |
| **Título da aba** | Nome longo | Apenas "🐳 DockerObs" |

### v1.6 (09/06/2026) — Monitor HTOP

Monitor `top -b -n 1` a cada 2s via WebSocket, com card na Observabilidade.

### v1.5 (09/06/2026) — Front-End Modernizado

Tailwind CSS, Vanilla Store (substitui Zustand), multi-camada Docker, Node 22, `.dockerignore`.

### v1.4 (09/06/2026) — Ajustes Swarm

Layout com scroll, build log auto-limpa 3s, flag `-f` removida.

### v1.3 (09/06/2026) — UI e Localização

Botões padronizados (inglês), build log 60vh, logo da baleia Docker.

### v1.2 (09/06/2026) — Correções Socket.IO

Socket único compartilhado via Context, stats em green thread eventlet.

### v1.1 (09/06/2026) — React + TypeScript

Migração de HTML vanilla para React 18 + TypeScript + Vite.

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

O DockerSwarm foi dividido em **duas sub-seções** na sidebar:

**📊 Observabilidade Swarm** (`/swarm/observabilidade`):
- **Swarm Init** com um clique
- **Leave Swarm** com modal de confirmação
- `docker node ls` com **Promote/Demote** por botão na linha
- **Worker Token** e **Manager Token** — modal com comando `join-token`
- `docker service ls` com **nome clicável** → modal de ações (scale + update-image)
- `docker service ps` com tasks de todos os serviços
- Busca de `docker stack services`

**🔗 Topologia Swarm** (`/swarm/topologia`):
- **Grafo visual** do cluster com cards de nós, serviços e réplicas expansíveis
- **Diagrama SVG conceitual** do Routing Mesh com overlays conectando nós
- **Diagrama SVG dinâmico** da topologia real: nós, serviços com contagem de réplicas e redes overlay compartilhadas
- **Redes Overlay** — mapa de conectividade entre serviços
- Resumo com contadores (nós, serviços, réplicas, redes)
- Legendas de cores e auto-refresh a cada 10s

**📝 Swarm Files** (`/swarm/files`):
- Navegador e editor de arquivos Swarm em **tela cheia** (igual DockerFile/Compose)
- **Stack deploy** com `-c` e nome do stack
- Editor com auto-save e Tab com **inserção de 2 espaços**

### 🖥️ Docker Exec — Terminal Interativo (xterm.js)

| Funcionalidade | Descrição |
|---|---|
| **xterm.js** | Terminal completo com rendering ANSI nativo |
| **PTY real** | `pty.openpty()` + `docker exec -it` — mesmo mecanismo do terminal nativo |
| **Cada tecla** | `term.onData` → WebSocket → PTY (Tab, Ctrl+C, setas, Backspace) |
| **Cores ANSI** | Paleta de 16 cores personalizada (tema roxo/escuro) |
| **Cursor** | Barra verde (`#34d399`) piscante |
| **Seleção/colagem** | Nativa do xterm.js |
| **Resize automático** | FitAddon + ResizeObserver |
| **`clear`** | Suporte nativo via ANSI |
| **`TERM`** | `xterm-256color` configurado |
| **Comando único** | Botão com caixa de texto inline para one-shot |

### 📋 Container Logs

- Streaming em tempo real com `docker logs --tail 100 -f`
- Cap de 100 linhas FIFO
- Reinício automático do worker ao trocar de container

### 🎨 Design

- Tema **roxo/escuro** com gradientes e box shadows em camadas
- **Glassmorphism** nos cards (backdrop-filter + blur)
- **Animações suaves** em transições de página, modais e toasts
- **Responsivo**: desktop, tablet, mobile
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
        │   ├── DockerExec/  # ContainerExecList, ExecTerminal, XtermTerminal
        │   └── Observabilidade/ # DockerCard, DockerTable, StatsLiveCard,
        │                        # ActionButtons, HtopTerminal
        ├── pages/           # 8 páginas (Observabilidade, DockerFile, Compose,
        │                    #    SwarmObservabilidade, SwarmFiles,
        │                    #    ContainerLogs, DockerExec)
        ├── store/           # Vanilla store (estado global)
        └── utils/           # Formatters, constantes
```

---

## Stack Tecnológica

| Camada | v1.0 | v1.1 | v1.4 | v1.5 | v1.8 | **v2.0** |
|---|---|---|---|---|---|---|
| **Backend** | Flask + Socket.IO | Flask + Socket.IO | Flask + Socket.IO | Flask + Socket.IO | Flask + Socket.IO + PTY | Flask + Socket.IO + **PTY raw** |
| **Frontend** | HTML + CSS + JS | **React 18 + TS + Vite** | React 18 + TS + Vite | **Tailwind** | Tailwind | Tailwind + **xterm.js** |
| **Terminal** | ❌ | ❌ | ❌ | ❌ | Input custom | **xterm.js** (ANSI, cursor, seleção) |
| **Protocolo** | — | — | — | — | `{line, done}` | **`{data, done}`** (raw chunks) |
| **Estado** | DOM | `useState` | `useState` | **Vanilla Store** | Vanilla Store | Vanilla Store |
| **Ícones** | Unicode | **Lucide + SVG** | **Baleia logo** | Lucide + SVG | Lucide + SVG | Lucide + SVG |
| **Roteamento** | `hash` | **React Router** | React Router | React Router | React Router | React Router |
| **Build** | Nenhum | **Vite** | Vite | Vite | Vite | Vite |
| **Socket** | Individual | Individual | **Context** | Context | Context | Context |
| **Container** | ubuntu:20.04 | **Multi-camada** | Multi-camada | **Node 22** | Node 22 | Node 22 |

### Bundles (v2.0)

| Chunk | Tamanho (gzip) | Conteúdo |
|-------|---------------|----------|
| `vendor-*.js` | ~53.5 kB | React, ReactDOM, Router |
| `icons-*.js` | ~3.9 kB | Lucide, SVG Docker |
| `socket-*.js` | ~13.0 kB | Socket.IO client |
| `xterm-*.js` | ~87 kB | @xterm/xterm + @xterm/addon-fit |
| `index-*.js` | ~57.8 kB | Código da aplicação |
| `index-*.css` | ~9.7 kB | Estilos (Tailwind + xterm.css) |
| **Total** | **~225 kB** | |

---

## Licença

MIT © [Pedro Reis](https://github.com/PedroHenriqueBRO)

---

> Feito com 🐳, ☕ e xterm.js por Pedro Reis
