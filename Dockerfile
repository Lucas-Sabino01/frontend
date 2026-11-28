# Multi-stage build para o LiftCore FrontEnd
FROM node:20-alpine AS build

WORKDIR /app

# Copia manifestos de dependências
COPY package.json package-lock.json* .npmrc* ./

# Instalação limpa e reprodutível das dependências
RUN npm ci || npm install

# Copia código-fonte do projeto
COPY . .

# Compilação otimizada para produção (Vite + TypeScript)
RUN npm run build

# Estágio de execução: Nginx Alpine ultraleve (< 25MB)
FROM nginx:1.27-alpine AS runtime

# Remove configuração padrão do Nginx
RUN rm -f /etc/nginx/conf.d/default.conf

# Copia configuração customizada com suporte a SPA e Proxy reverso para /api
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copia os artefatos estáticos compilados do estágio anterior
COPY --from=build /app/dist /usr/share/nginx/html

# Expõe a porta padrão HTTP
EXPOSE 80

# Inicia o servidor Nginx
CMD ["nginx", "-g", "daemon off;"]
