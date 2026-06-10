# Seção 4 — DockerSwarm

**Auditoria: Pedro Reis · [github.com/PedroHenriqueBRO](https://github.com/PedroHenriqueBRO)**

---

A seção **DockerSwarm** permite gerenciar stacks e serviços Docker Swarm, com navegador de arquivos, editor, deploy e observabilidade.

## Layout

Três sub-áreas organizadas verticalmente:

### 1. Observabilidade Swarm

**Botões:**
- 🔄 **Swarm Init** — Inicializa o swarm (`docker swarm init`). Mostra resultado ou erro.
- 🔄 **Service LS** — Atualiza lista de serviços
- 🔑 **Worker Token** — Exibe o comando `docker swarm join-token worker` para adicionar nodes como worker
- 🔑 **Manager Token** — Exibe o comando `docker swarm join-token manager` para adicionar nodes como manager

**docker service ls**
Tabela com ID, NAME (clicável), MODE, REPLICAS, IMAGE, PORTS.
- **Clique no nome** → modal com duas ações:
  - **Escalar réplicas**: toggle + input numérico → `docker service scale <service>=<N>`
  - **Atualizar imagem**: toggle + input texto → `docker service update --image <imagem> <service>`

**docker service ps**
Mostra tasks de **todos** os serviços listados pelo service ls. Colunas: SERVIÇO, TASK ID, IMAGE, DESIRED, CURRENT, NODE.

**docker node ls**
Mostra os nodes do cluster Swarm. Colunas: ID, HOSTNAME, STATUS, AVAILABILITY, MANAGER STATUS, AÇÕES.
- Botão **Promote**: converte worker em manager (aparece para nodes sem ManagerStatus)
- Botão **Demote**: converte manager reachable em worker (aparece para nodes com Reachable)

**docker stack services**
- Campo de texto para nome do stack
- Botão 🔍 Buscar
- Exibe serviços do stack especificado

### 2. Navegador de Arquivos Swarm

- Diretório base: `<root>/Docker/DockerSwarm/`
- Filtro: apenas arquivos `.yml` e `.yaml`
- Criação de pastas e arquivos swarm (mesmo padrão das outras seções)

Template de arquivo swarm:
```yaml
version: '3.8'
services:
  app:
    image: nginx:latest
    deploy:
      replicas: 3
      restart_policy:
        condition: any
    ports:
      - "80:80"
```

### 3. Editor + Deploy

**Editor:** Textarea monospace com auto-save.

**Deploy:**
- ☑ Flag `-c`: ativa campo para nome do arquivo (sem `.yml`, adicionado automaticamente)
- Se um arquivo estiver selecionado no navegador, o campo é preenchido automaticamente
- Campo obrigatório: **Stack name**
- Botão 🚀 **DEPLOY**

Comando executado:
```bash
docker stack deploy -c <arquivo>.yml <stack-name>
```

Log de deploy exibido em tempo real via WebSocket.
