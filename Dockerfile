# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS deps
ARG TARGETARCH
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY server/package.json server/
COPY client/package.json client/
# macOS/Windows lockfiles omit Linux natives (npm optional-deps bug).
# esbuild publishes one linux binary per arch. Rollup, Lightning CSS,
# Tailwind, and sharp need the glibc builds. Pin sharp to the 0.33 line.
RUN set -eux; \
    case "$TARGETARCH" in \
      amd64) cpu=x64 ;; \
      arm64) cpu=arm64 ;; \
      *) echo "unsupported architecture: $TARGETARCH"; exit 1 ;; \
    esac; \
    npm ci \
    && root_esbuild="$(node -p "require('esbuild/package.json').version")" \
    && npm install --no-save \
      "@esbuild/linux-${cpu}@${root_esbuild}" \
      "@rollup/rollup-linux-${cpu}-gnu" \
      "lightningcss-linux-${cpu}-gnu" \
      "@tailwindcss/oxide-linux-${cpu}-gnu" \
      "@img/sharp-linux-${cpu}@0.33.5" \
      "@img/sharp-libvips-linux-${cpu}@1.0.4"; \
    if [ -f server/node_modules/esbuild/package.json ]; then \
      server_esbuild="$(node -p "require('./server/node_modules/esbuild/package.json').version")"; \
      if [ "$server_esbuild" != "$root_esbuild" ]; then \
        npm install --no-save --prefix server/node_modules/esbuild \
          "@esbuild/linux-${cpu}@${server_esbuild}"; \
      fi; \
    fi

FROM node:22-bookworm-slim AS build
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
# npm workspaces hoist into the root node_modules
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package-lock.json ./package-lock.json
COPY . .
RUN npm run build \
  && node scripts/stage-server-runtime.mjs /runtime/node_modules

FROM node:22-bookworm-slim AS runner
ENV NODE_ENV=production \
    NODE_OPTIONS=--enable-source-maps \
    PORT=5174 \
    CONFIG_PATH=/data/config \
    OUTPUT_PATH=/data/output \
    CACHE_PATH=/data/cache \
    LIBRARY_PATH=/library \
    ETV_LIBRARY_PATH=/promos \
    FFMPEG_PATH=/usr/bin/ffmpeg \
    FFPROBE_PATH=/usr/bin/ffprobe

# Bookworm ffmpeg is built with NVENC and VAAPI, and with libmfx on amd64.
# NVIDIA's libnvidia-encode comes from the host via nvidia-container-toolkit,
# so it is not installed here. Intel iHD and oneVPL are amd64 non-free
# packages. Mesa covers AMD and Nouveau. AMF is Windows. VideoToolbox is macOS.
RUN set -eux; \
    if [ -f /etc/apt/sources.list.d/debian.sources ]; then \
      sed -i 's/Components: main/Components: main contrib non-free non-free-firmware/' \
        /etc/apt/sources.list.d/debian.sources; \
    fi; \
    apt-get update; \
    apt-get install -y --no-install-recommends \
      ffmpeg \
      vainfo \
      mesa-va-drivers; \
    for pkg in i965-va-driver intel-media-va-driver libmfx-gen1.2; do \
      apt-get install -y --no-install-recommends "$pkg" || echo "$pkg unavailable"; \
    done; \
    apt-get install -y --no-install-recommends fonts-noto-core; \
    ttf="$(find /usr/share/fonts -name 'NotoSans-Regular.ttf' | head -n 1)"; \
    test -n "$ttf"; \
    mkdir -p /opt/fonts; \
    cp "$ttf" /opt/fonts/NotoSans-Regular.ttf; \
    apt-get purge -y fonts-noto-core; \
    apt-get autoremove -y; \
    rm -rf /var/lib/apt/lists/*; \
    ffmpeg -hide_banner -encoders | grep -q h264_nvenc; \
    ffmpeg -hide_banner -encoders | grep -q h264_vaapi; \
    find /usr/lib -name 'radeonsi_drv_video.so' | grep -q .

WORKDIR /app

# --chown on COPY so ownership is set in this layer. A later `chown -R /app`
# would copy every file into a second layer and roughly double the image.
COPY --chown=node:node --from=build /app/package.json ./
COPY --chown=node:node --from=build /app/server/package.json ./server/package.json
COPY --chown=node:node --from=build /app/server/dist ./server/dist
COPY --chown=node:node --from=build /runtime/node_modules ./node_modules
COPY --chown=node:node --from=build /app/client/dist ./client/dist
COPY --chown=node:node --from=build /app/assets ./assets

# /data is config, output, and cache. Bind-mount host folders over these paths.
# The process runs as the image `node` user (uid/gid 1000).
RUN mkdir -p /data/config /data/output /data/cache /library /promos /app/assets/fonts \
  && cp /opt/fonts/NotoSans-Regular.ttf /app/assets/fonts/NotoSans-Regular.ttf \
  && chown -R node:node /data /library /promos /app/assets/fonts

USER node
EXPOSE 5174
CMD ["node", "server/dist/index.js"]
