import {PGlite} from '@electric-sql/pglite'; import {PGLiteSocketServer} from '@electric-sql/pglite-socket'; import fs from 'fs';
const db=await PGlite.create(); await db.exec(fs.readFileSync('../server/schema.sql','utf8'));
await db.query("update coco.admin set activacion=encode(sha256(convert_to($1::text,'UTF8')),'hex'),activacion_vence=now()+interval '1 day'",['abababababababababababababababababababababababab']);
await new PGLiteSocketServer({db,port:5544,host:'127.0.0.1',maxConnections:10}).start(); console.log('db lista');
