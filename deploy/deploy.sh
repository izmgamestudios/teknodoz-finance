#!/usr/bin/env bash
# deploy/deploy.sh — Kullanım: ./deploy/deploy.sh [kullanici@sunucu] (varsayılan: root@80.253.240.243)
# Gereksinim: yerelde ssh + git; sunucuda Docker + docker compose eklentisi.
set -euo pipefail

TARGET="${1:-root@80.253.240.243}"
APP_DIR="/opt/teknodoz-finance"

cd "$(git rev-parse --show-toplevel)"

# Yerel mod: ./deploy/deploy.sh local  → betiği doğrudan sunucunun üzerinde çalıştırırken kullan.
if [ "$TARGET" = "local" ]; then
  command -v docker >/dev/null || { echo "Docker kuruluyor..."; curl -fsSL https://get.docker.com | sh; }
  docker compose up -d --build --remove-orphans
  for i in $(seq 1 10); do
    curl -fsS http://127.0.0.1:${HOST_PORT:-80}/healthz >/dev/null 2>&1 && { echo "✔ Yayında: http://$(hostname -I | awk "{print \$1}"):${HOST_PORT:-80}/"; exit 0; }
    sleep 3
  done
  echo "✘ Sağlık kontrolü başarısız: docker compose logs --tail=50" >&2
  exit 1
fi
if [ -n "$(git status --porcelain)" ]; then
  echo "UYARI: commit edilmemiş değişiklikler var; yalnızca HEAD deploy edilir." >&2
fi

echo "→ SSH bağlantısı kontrol ediliyor: $TARGET"
ssh -o BatchMode=yes "$TARGET" true || { echo "SSH bağlantısı kurulamadı (anahtar/erişim). Sunucunun üzerindeysen: ./deploy/deploy.sh local" >&2; exit 1; }
ssh "$TARGET" 'command -v docker >/dev/null && docker compose version >/dev/null' \
  || { echo "Sunucuda Docker/compose yok. Kurulum: curl -fsSL https://get.docker.com | sh" >&2; exit 1; }

echo "→ Kod gönderiliyor (git archive HEAD)"
ssh "$TARGET" "mkdir -p $APP_DIR && find $APP_DIR -mindepth 1 -delete"
git archive HEAD | ssh "$TARGET" "tar -x -C $APP_DIR"

echo "→ Build + başlat"
ssh "$TARGET" "cd $APP_DIR && docker compose up -d --build --remove-orphans && docker image prune -f >/dev/null"

echo "→ Sağlık kontrolü"
for i in 1 2 3 4 5 6 7 8 9 10; do
  if ssh "$TARGET" "curl -fsS http://127.0.0.1:${HOST_PORT:-80}/healthz" >/dev/null 2>&1; then
    echo "✔ Yayında: http://${TARGET#*@}/"
    exit 0
  fi
  sleep 3
done
echo "✘ Sağlık kontrolü başarısız: ssh $TARGET 'cd $APP_DIR && docker compose logs --tail=50'" >&2
exit 1
