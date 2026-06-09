# Seção 2 — DockerFile

**Auditoria: Pedro Reis · [github.com/PedroHenriqueBRO](https://github.com/PedroHenriqueBRO)**

---

A seção **DockerFile** permite navegar, criar e editar Dockerfiles no diretório `<root>/Docker/DockerFiles/`, além de executar builds.

## Layout

Dois painéis lado a lado:

### Painel Esquerdo — Navegador de Arquivos

- Exibe o **pwd** atual no topo (ex: `📁 /`)
- Lista subpastas e arquivos do diretório corrente
- Clique em **pasta** → navega para dentro dela
- Clique em **arquivo Dockerfile** → abre no editor à direita
- **Não é possível navegar acima do diretório DockerFiles/**

### Ações do Navegador

1. **Criar Pasta**:
   - Digite o nome no campo
   - Clique no ícone 📁
   - A pasta é criada no pwd atual

2. **Criar Dockerfile**:
   - Digite o nome no campo (opcional — se vazio, cria `Dockerfile`)
   - Clique no ícone 🐳
   - O arquivo é criado com template padrão e aberto no editor

### Painel Direito — Editor + Build

**Editor:**
- Textarea monospace com suporte a tabs
- Nome do arquivo exibido no topo
- Indicador de salvamento: ✔ Salvo / ✏️ Editando... / ✖ Erro
- **Auto-save**: salva automaticamente 1.5s após a última digitação

**Build:**
1. Flag `-t`: ativa campo para nome da imagem (ex: `minha-app:latest`)
2. Flag `-f`: ativa campo para caminho do Dockerfile (se um arquivo estiver selecionado, é preenchido automaticamente)
3. Clique em **🔨 BUILD**
4. Log de build é exibido em tempo real via WebSocket

### Comando executado

```bash
docker build -t <tag> -f <dockerfile> <workdir>
```
