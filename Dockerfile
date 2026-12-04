FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY dist/ dist/

ENV MCP_TRANSPORT=http
ENV PORT=3100

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://' + (process.env.HOST === '::1' ? '[::1]' : '127.0.0.1') + ':' + (process.env.PORT || '3100') + '/health', {headers: {Authorization: 'Bearer ' + process.env.MCP_HTTP_TOKEN}}).then(r => r.ok ? process.exit(0) : process.exit(1)).catch(() => process.exit(1))"

ENTRYPOINT ["node", "dist/index.js"]
