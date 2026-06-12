# Seção 4 — DockerSwarm

**Autoria: Pedro Reis · [github.com/PedroHenriqueBRO](https://github.com/PedroHenriqueBRO)**

---

A seção **DockerSwarm** permite gerenciar stacks e serviços Docker Swarm, com navegador de arquivos, editor, deploy, observabilidade e visualização de topologia.

## Layout

Três sub-áreas:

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
Mostra tasks de **todos** os serviços listados pelo service ls. Colunas: SERVIÇO, TASK ID, IMAGE, DESIRED, CURRENT, NODE. Botão **Inspect** por task.

**docker node ls**
Mostra os nodes do cluster Swarm. Colunas: ID, HOSTNAME, STATUS, AVAILABILITY, MANAGER STATUS, AÇÕES.
- Botão **Promote**: converte worker em manager
- Botão **Demote**: converte manager reachable em worker

**docker stack ls**
Lista completa de stacks com nome clicável para ver services. Botão **Remove** com ConfirmModal.

### 2. Topologia Swarm

**Endpoint:** `/api/docker/swarm-topology` — coleta nodes, services (com redes overlay via inspect), tasks e redes overlay em uma chamada.

**Visualização:**
- **Diagrama SVG conceitual** do Routing Mesh: representação ilustrativa de como o routing mesh do Swarm e as redes overlay conectam serviços entre nós (3 nós de exemplo com labels nos gaps entre eles)
- **Diagrama SVG dinâmico** da topologia real: renderiza os dados atuais do cluster — nós com seus serviços, contagem de réplicas por serviço em cada nó, e linhas tracejadas para redes overlay compartilhadas entre nós
- **Cards de Nós**: grid responsivo com cada nó mostrando:
  - Nome, ID, Status, badge Manager/Leader/Worker
  - Serviços rodando naquele nó com bolinha colorida por service
  - Clique no serviço para expandir e ver **réplicas** individuais com estado (running/pending/failed)
- **Redes Overlay do Cluster**: cards com tags dos serviços em cada rede

**Auto-refresh** a cada 10s.

### 3. Navegador de Arquivos Swarm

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

### 4. Editor + Deploy

**Editor:** Textarea monospace com auto-save.

**Deploy:**
- ☑ Flag `-c`: ativa campo para nome do arquivo
- Se um arquivo estiver selecionado no navegador, o campo é preenchido automaticamente
- Campo obrigatório: **Stack name**
- Botão 🚀 **DEPLOY**

Comando executado:
```bash
docker stack deploy -c <arquivo>.yml <stack-name>
```

Log de deploy exibido em tempo real via WebSocket.
