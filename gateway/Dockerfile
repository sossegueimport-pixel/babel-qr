# Build a partir da raiz do repositório:  docker build -f gateway/Dockerfile -t tt-efi-gateway .
# Segredos entram SOMENTE como variáveis de ambiente/secrets da plataforma de contêiner.
FROM node:22-alpine
WORKDIR /app
COPY gateway/server.ts gateway/server.ts
COPY src/lib/billing/providers/efi-gateway-protocol.ts src/lib/billing/providers/efi-gateway-protocol.ts
USER node
ENV NODE_ENV=production PORT=8080
EXPOSE 8080
CMD ["node", "--experimental-strip-types", "gateway/server.ts"]
