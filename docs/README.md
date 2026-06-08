# 🐳 DockerObs — Docker Monitoring & Management Web App

**Auditoria: Pedro Reis · [github.com/PedroHenriqueBRO](https://github.com/PedroHenriqueBRO)**

---

DockerObs é uma aplicação web single-page (SPA) para monitorar e gerenciar recursos Docker diretamente do navegador. A interface tem tema Docker azul escuro com ícone de baleia, sidebar de navegação e suporte em tempo real para `docker stats`.

## Pré-requisitos

- **Docker Engine** instalada e rodando (comando `docker` disponível no PATH)
- **Python 3.12+** e `pip`
- Navegador moderno (Chrome, Firefox, Edge)

## Como Rodar

```bash
# 1. Entre no diretório do projeto
cd dockerobs

# 2. Execute o launcher (cria venv, instala deps, inicia servidor)
./run.sh
```

Ou manualmente:

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

Acesse: **http://localhost:5000**

## Estrutura do Projeto

```
dockerobs/
├── app.py                    # Servidor Flask + Socket.IO
├── requirements.txt          # Dependências Python
├── templates/
│   └── index.html            # Página única SPA
├── static/
│   ├── css/
│   │   └── style.css         # Tema e layout
│   └── js/
│       ├── app.js            # Roteamento, modais, toasts
│       ├── docker.js         # Cards de observabilidade
│       ├── files.js          # Navegador de arquivos, editor, build
│       └── websocket.js      # Cliente Socket.IO para stats
├── docs/
│   ├── README.md             # Este arquivo
│   ├── SECAO1-OBSERVABILIDADE.md
│   ├── SECAO2-DOCKERFILE.md
│   ├── SECAO3-COMPOSE.md
│   └── SECAO4-SWARM.md
└── run.sh                    # Script de inicialização
```

## Configuração

O diretório raiz para os arquivos Docker é configurável. Por padrão, é `~/DockerObsRoot/`. Para alterar:

```bash
curl -X POST http://localhost:5000/api/config \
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
| **DockerFile** | Navegador de arquivos, editor com auto-save, build com flags -t e -f |
| **DockerCompose** | Navegador de compose, editor, up/down com flags |
| **DockerSwarm** | Navegador swarm, swarm init, service ls/ps, stack deploy, stack services |

## Auditoria

**Auditoria: Pedro Reis · [github.com/PedroHenriqueBRO](https://github.com/PedroHenriqueBRO)**
