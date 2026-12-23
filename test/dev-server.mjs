// npm run dev → http://localhost:8123 : 사이트와 시험용 DB를 한꺼번에 띄움 (끄면 기록은 사라짐). 관리자 열쇠는 local-admin-key
import http from 'node:http'; import {readFile} from 'node:fs/promises'; import {makeDb} from './db.mjs';
const {db, call} = await makeDb(), root = new URL('../', import.meta.url), T = {html:'text/html', js:'text/javascript', css:'text/css', svg:'image/svg+xml', png:'image/png'};
await db.query("update ssr.config set admin=sha256(convert_to('local-admin-key','UTF8'))");
http.createServer(async (q, r) => { const p = new URL(q.url, 'http://x').pathname, send = (c, b, t) => { r.writeHead(c, {'content-type':t + ';charset=utf-8', 'cache-control':'no-store'}); r.end(b); };
 try { if (p.startsWith('/rest/v1/rpc/ssr_')) { let b = ''; for await (const c of q) b += c; try { send(200, JSON.stringify(await call(p.slice(17), JSON.parse(b || '{}'), q.headers['x-test-ip'] || '1.1.1.1')), 'application/json'); } catch (e) { send(400, JSON.stringify({message:e.message}), 'application/json'); } return; }
  if (p == '/js/config.js') return send(200, "export const SUPABASE_URL=location.origin,SUPABASE_KEY='local',CONTACT='';", T.js);
  const f = p == '/' ? 'index.html' : p.slice(1); if (f.includes('..')) throw 0; send(200, await readFile(new URL(f, root)), T[f.split('.').pop()] || 'text/plain'); } catch { send(404, 'not found', 'text/plain'); }
}).listen(process.env.PORT || 8123, '127.0.0.1', () => console.log('http://localhost:' + (process.env.PORT || 8123)));
