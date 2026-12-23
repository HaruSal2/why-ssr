// 시험용 진짜 Postgres(PGlite). Supabase 처럼 anon 역할로 함수를 부릅니다.
import {PGlite} from '@electric-sql/pglite'; import {readFileSync as rd} from 'node:fs';
export async function makeDb(){ const db = await PGlite.create(); await db.exec('create role anon; create role authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated; grant usage on schema public to anon, authenticated;');
 for (const f of ['01_server.sql','02_samples.sql','01_server.sql','02_samples.sql']) await db.exec(rd(new URL('../sql/' + f, import.meta.url), 'utf8')); // 두 번 돌려도 괜찮은지 함께 확인
 const call = (fn, args = {}, ip = '1.1.1.1') => db.transaction(async tx => { await tx.query("select set_config('request.headers',$1,true)", [JSON.stringify({'cf-connecting-ip':ip})]); await tx.exec('set local role anon');
  const k = Object.keys(args); if (!/^\w+$/.test(fn) || k.some(x => !/^\w+$/.test(x))) throw new Error('이름');
  const r = await tx.query(`select public.ssr_${fn}(${k.map((x, i) => `${x} => $${i + 1}${x == 'p_strokes' ? '::text::jsonb' : ''}`).join(',')}) r`, k.map(x => x == 'p_strokes' ? JSON.stringify(args[x]) : args[x])); return r.rows[0].r; });
 return {db, call}; }
