# Seção 3 — DockerCompose

**Auditoria: Pedro Reis · [github.com/PedroHenriqueBRO](https://github.com/PedroHenriqueBRO)**

---

A seção **DockerCompose** permite navegar, criar e editar arquivos Compose (`.yml`) no diretório `<root>/Docker/DockerCompose/`, além de executar `up` e `down`.

## Layout

Dois painéis lado a lado (mesmo estilo da seção DockerFile).

### Navegador

- Exibe apenas arquivos `.yml` e `.yaml` (filtrados)
- Mesmas funcionalidades de navegação e criação de pastas
- **Novo arquivo Compose**: digite o nome (sem extensão) e clique 🐳
  - Cria `docker-compose.yml` com template padrão se nome vazio
  - Extensão `.yml` adicionada automaticamente se não informada

### Editor

- Textarea monospace com auto-save
- Template inicial:
  ```yaml
  version: '3.8'
  services:
    app:
      image: nginx:latest
      ports:
        - "80:80"
  ```

## Ações

### Up (⬆)

Flags disponíveis:
- ☑ `-d` (detached mode)
- ☑ `--build` (reconstruir imagens)
- ☑ `--force-recreate` (forçar recriação)

Comando executado:
```bash
docker compose -f <arquivo> up [-d] [--build] [--force-recreate]
```

### Down (⬇)

Sem flags. Comando:
```bash
docker compose -f <arquivo> down
```

### Log

O output de `up` e `down` é exibido em tempo real via WebSocket em um painel de log abaixo dos botões.
