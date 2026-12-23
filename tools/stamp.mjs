// 올리기 전에 한 번: node tools/stamp.mjs → 파일 주소 끝의 ?v= 를 새로 바꿔서, 손님 브라우저가 옛 파일과 새 파일을 섞어 쓰지 않게 함
import {readFileSync as rd, writeFileSync as wr, readdirSync as ls} from 'node:fs'; import {createHash} from 'node:crypto';
const js = ls('js').filter(f => f.endsWith('.js')).map(f => 'js/' + f), all = [...js, 'index.html', 'admin.html'], strip = s => s.replace(/(\.(?:js|css))\?v=\w+/g, '$1');
const v = createHash('sha256').update([...all, 'css/style.css'].map(f => strip(rd(f, 'utf8'))).join('\0')).digest('hex').slice(0, 8);
for (const f of all) wr(f, strip(rd(f, 'utf8')).replace(f.endsWith('.html') ? /((?:src|href)="(?:js|css)\/[\w.]+\.(?:js|css))"/g : /(from '\.\/[\w.]+\.js)'/g, (m, a) => a + '?v=' + v + m.slice(-1)));
console.log('v=' + v);
