# Uso: bash up.sh  (desde la carpeta de trabajo, con ../server al lado). Enciende base simulada, servidor y sitio.
cd "$(dirname "$0")"; pkill -f "node db.mjs"; pkill -f "server/index.ts"; sleep 1
(node db.mjs > db.log 2>&1 &); sleep 6; tail -c 300 db.log
(COCO_MAX=1 COCO_DB=postgres://postgres:postgres@127.0.0.1:5544/postgres npx deno run --node-modules-dir=none -A ../server/index.ts > api.log 2>&1 &); sleep 12; tail -c 300 api.log
