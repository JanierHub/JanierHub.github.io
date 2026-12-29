pkill -f "node db.mjs"; pkill -f "server/index.ts"; sleep 1
cd /home/claude/coco/test; (node db.mjs > db.log 2>&1 &); sleep 5; tail -c 300 db.log
(COCO_MAX=1 COCO_DB=postgres://postgres:postgres@127.0.0.1:5544/postgres npx deno run -A ../server/index.ts > api.log 2>&1 &); sleep 4
