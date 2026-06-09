# Seção 1 — Observabilidade Geral

**Auditoria: Pedro Reis · [github.com/PedroHenriqueBRO](https://github.com/PedroHenriqueBRO)**

---

A seção **Observabilidade Geral** exibe 6 cards com informações sobre os recursos Docker do sistema:

## Cards

### docker ps
Lista containers em execução. Colunas: NOME, IMAGEM, STATUS, PORTAS.

### docker container ls -a
Lista todos os containers (rodando e parados). Colunas: NOME, IMAGEM, STATUS, CRIADO.

**Ações por container:**
- ▶ **Start** — Inicia o container (disponível quando parado)
- ⏹ **Parar** — Para o container (disponível quando rodando)
- 🗑 **Remover** — Remove o container (disponível apenas se já estiver parado)
- 🔍 **Inspect** — Abre modal com JSON de inspeção

### docker image ls
Lista imagens Docker. Colunas: REPOSITÓRIO, TAG, IMAGE ID, TAMANHO.

**Ações:** Remover, Inspect

### docker volume ls
Lista volumes Docker. Colunas: DRIVER, VOLUME NAME.

**Ações:** Remover, Inspect

### docker network ls
Lista networks Docker. Colunas: NETWORK ID, NAME, DRIVER, SCOPE.

**Ações:** Remover, Inspect

### docker container stats
Exibe estatísticas em **tempo real** dos containers em execução (CPU, memória, I/O de rede e bloco).

- Atualiza a cada ~2 segundos via WebSocket (Socket.IO)
- Indicador 🔴 LIVE mostra que está ativo
- Disponível apenas na seção Observabilidade (desativa ao sair)

## Atualização

- Cards 1-5: atualização automática a cada 10 segundos + manual via botão 🔄
- Card stats: atualização em tempo real (~2s) via WebSocket
- Após qualquer ação (start/stop/remove): refresh imediato

## Inspect Modal

Ao clicar em 🔍 Inspect:
1. Requisição para `/api/docker/inspect`
2. Modal centralizado com backdrop escuro
3. JSON formatado com syntax highlighting básico
4. Botões: Copiar 📋 e Fechar
5. Fechar com ✕, clique fora ou tecla ESC
