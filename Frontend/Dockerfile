# The built website, with Caddy in front. Used by ../compose.yaml
FROM node:26-slim AS build
WORKDIR /site
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG SITE_URL
# No VITE_API_URL: the API is at the same address
RUN VITE_API_URL= VITE_SITE_URL="$SITE_URL" npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /site/dist /srv
