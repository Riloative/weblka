# CMS image (internal network only). Build from the repository root:
#   docker build -f apps/cms/Dockerfile -t weblka-cms .
FROM node:26-alpine AS build
WORKDIR /repo
RUN apk add --no-cache libc6-compat && npm install --global pnpm@10.28.0
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/cms/package.json apps/cms/
RUN pnpm install --frozen-lockfile --filter @weblka/cms...
COPY apps/cms apps/cms
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @weblka/cms build

FROM node:26-alpine
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3100
WORKDIR /app
COPY --from=build /repo/apps/cms/.next/standalone ./
COPY --from=build /repo/apps/cms/.next/static ./apps/cms/.next/static
# Uploads live on a mounted volume, never in the image.
RUN mkdir -p /data/media /data/documents && chown -R node:node /data
ENV CMS_MEDIA_DIR=/data/media CMS_DOCUMENTS_DIR=/data/documents
VOLUME ["/data"]
USER node
EXPOSE 3100
CMD ["node", "apps/cms/server.js"]
