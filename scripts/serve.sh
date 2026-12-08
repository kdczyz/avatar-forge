#!/usr/bin/env bash
# 守护式公网预览：保证 vite preview + cloudflared quick tunnel 常驻，
# 并把当前公网地址写入 /tmp/avatar-forge-url.txt，每 10 秒自检一次。
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT=4173
URL_FILE=/tmp/avatar-forge-url.txt
LOG_DIR=/tmp
cd "$ROOT"

ensure_preview() {
  if ! curl -sf -o /dev/null "http://127.0.0.1:$PORT/"; then
    ( fuser -k "$PORT/tcp" 2>/dev/null || true )
    nohup setsid npx vite preview > "$LOG_DIR/avatar-forge-preview.log" 2>&1 < /dev/null &
  fi
}

ensure_tunnel() {
  if ! pgrep -f "cloudflared tunnel --url http://127.0.0.1:$PORT --protocol http2" >/dev/null; then
    : > "$LOG_DIR/avatar-forge-tunnel.log"
    nohup setsid cloudflared tunnel --url "http://127.0.0.1:$PORT" --protocol http2 --no-autoupdate > "$LOG_DIR/avatar-forge-tunnel.log" 2>&1 < /dev/null &
  fi
}

refresh_url() {
  local url
  url="$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$LOG_DIR/avatar-forge-tunnel.log" 2>/dev/null | head -1 || true)"
  if [ -n "$url" ]; then
    printf '%s\n' "$url" > "$URL_FILE"
  fi
}

while true; do
  ensure_preview
  ensure_tunnel
  sleep 3
  refresh_url
  sleep 7
done
