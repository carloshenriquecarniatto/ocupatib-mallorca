#!/bin/bash
# Dos servidores de demo en la LAN: emisor (3000) y receptor (3001).
# Uso: scripts/demo-two-devices.sh [start|stop]
set -euo pipefail

HOST="192.168.0.9"
PID_DIR="/tmp/ocupatib-demo"
mkdir -p "$PID_DIR"

start() {
  local root
  root="$(cd "$(dirname "$0")/.." && pwd)"
  cd "$root"
  if ! test -d .next; then
    echo "Compilando producción…"
    npm run build
  fi
  for port in 3000 3001; do
    if lsof -ti tcp:"$port" >/dev/null 2>&1; then
      echo "Puerto $port ya en uso; no se inicia otra instancia."
      continue
    fi
    nohup ./node_modules/.bin/next start --hostname "$HOST" --port "$port" \
      > "$PID_DIR/server-$port.log" 2>&1 &
    echo "$!" > "$PID_DIR/server-$port.pid"
  done
  sleep 2
  echo "Emisor:   http://$HOST:3000"
  echo "Receptor: http://$HOST:3001"
  echo "Registros: $PID_DIR/server-*.log"
}

stop() {
  for port in 3000 3001; do
    local pid_file="$PID_DIR/server-$port.pid"
    if test -f "$pid_file"; then
      kill "$(cat "$pid_file")" 2>/dev/null || true
      rm -f "$pid_file"
    fi
    lsof -ti tcp:"$port" 2>/dev/null | xargs -r kill 2>/dev/null || true
  done
  echo "Servidores detenidos."
}

case "${1:-start}" in
  start) start ;;
  stop) stop ;;
  *) echo "Uso: $0 [start|stop]" >&2; exit 2 ;;
esac
