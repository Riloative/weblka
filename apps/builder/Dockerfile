# Site builder image (internal network only). Build from the repository root:
#   docker build -f apps/builder/Dockerfile -t weblka-builder .
# It contains the website's source and its build tools, and needs no internet access at run time.
FROM node:26-alpine
WORKDIR /repo
RUN npm install --global pnpm@10.28.0
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/
COPY apps/builder/package.json apps/builder/
RUN pnpm install --frozen-lockfile --filter @weblka/web... --filter @weblka/builder...
COPY apps/web apps/web
COPY apps/builder apps/builder
RUN pnpm --filter @weblka/builder build \
 # The build downloads CMS files into apps/web/public and writes caches next to the source.
 && mkdir -p /srv/site && chown -R node:node /srv/site /repo/apps/web
ENV NODE_ENV=production ASTRO_TELEMETRY_DISABLED=1 BUILDER_HOST=0.0.0.0 BUILDER_PORT=8788 \
    BUILDER_SITE_ROOT=/srv/site BUILDER_REPO_DIR=/repo
VOLUME ["/srv/site"]
USER node
WORKDIR /repo/apps/builder
EXPOSE 8788
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD node -e "fetch('http://127.0.0.1:8788/health').then(r=>process.exit(r.status<500||r.status===503?0:1),()=>process.exit(1))"
CMD ["node", "dist/server.js"]
