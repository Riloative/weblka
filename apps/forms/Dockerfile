# Forms API image. Build from the repository root:
#   docker build -f apps/forms/Dockerfile -t weblka-forms .
FROM node:26-alpine AS build
WORKDIR /repo
RUN npm install --global pnpm@10.28.0
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/forms/package.json apps/forms/
RUN pnpm install --frozen-lockfile --filter @weblka/forms...
COPY apps/forms apps/forms
RUN pnpm --filter @weblka/forms build \
 && pnpm --filter @weblka/forms deploy --legacy --prod /out \
 && cp -r apps/forms/dist /out/dist

FROM node:26-alpine
ENV NODE_ENV=production FORMS_HOST=0.0.0.0 FORMS_PORT=8787
WORKDIR /app
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/package.json ./
COPY --from=build /out/dist ./dist
COPY apps/forms/sql ./sql
# Unprivileged user, no shell tools needed at run time; run with a read-only root filesystem.
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://127.0.0.1:8787/api/forms/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/server.js"]
