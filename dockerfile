FROM ubuntu:20.04
WORKDIR /DockerObs
ENV DEBIAN_FRONTEND=noninteractive

# 1. Instala dependências básicas do Ubuntu e repositório do Docker
RUN apt-get update && apt-get install -y ca-certificates curl
RUN install -m 0755 -d /etc/apt/keyrings && curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc && chmod a+r /etc/apt/keyrings/docker.asc
RUN echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu focal stable" > /etc/apt/sources.list.d/docker.list

# 2. Instala o Motor do Docker e o Node.js 22 + Python + Git
RUN apt-get update && apt-get install -y \
    docker-ce \
    docker-ce-cli \
    containerd.io \
    docker-buildx-plugin \
    docker-compose-plugin \
    htop \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y git python3-venv python3-pip nodejs \
    && npm install -g npm@latest \
    && rm -rf /var/lib/apt/lists/*

# 3. Copia primeiro os arquivos de dependências (Otimização de Cache)
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt  

# 4. Copia os arquivos do frontend e compila o Vite/React (Caminho Absoluto CORRIGIDO)
COPY frontend/package*.json /DockerObs/frontend/
WORKDIR /DockerObs/frontend
RUN npm ci

# Copia o resto do código do frontend e builda
COPY frontend/ /DockerObs/frontend/
RUN npm run build

# 5. Copia o resto dos arquivos do backend e volta para a raiz
WORKDIR /DockerObs
COPY . .

EXPOSE 5050
CMD ["bash", "./start.sh"]
