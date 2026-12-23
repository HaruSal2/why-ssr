// 서버가 연결되지 않았을 때 혼자 돌아가는 가짜 서버. api.js 와 같은 함수를 가집니다.
import {CARDS, WAIT, HALF} from './samples.js?v=9e8d6277';
const KEY = 'why-ssr-demo', ODDS = [['N',40],['R',30],['SR',20],['SSR',10]];
const pick = a => a[Math.random() * a.length | 0];
const roll = () => { let r = Math.random() * 100; for (const [g, n] of ODDS) if ((r -= n) < 0) return g; return 'N'; };
export function demo(err){
 let S = {t:10, own:{}, mine:[], id:1000}; try { S = {...S, ...JSON.parse(localStorage.getItem(KEY) || '{}')}; } catch {}
 const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
 let job; const add = c => { S.t = Math.min(99, S.t + 1); c = {...c, id:++S.id, seed:false, p:0}; S.mine.unshift(c); S.mine.length = Math.min(30, S.mine.length); save(); return {t:S.t, card:c}; };
 const fin = c => { const d = pick(CARDS); return {st:3, n:d.n, k:d.k, e:d.e, f:d.f, ...c}; };
 return {ready:true, join:async () => ({t:S.t, done:CARDS.length, w1:WAIT.length, w2:HALF.length}),
  take:async k => job = k == 'name' ? {...pick(WAIT), id:1, g:roll()} : {...pick(HALF), id:2},
  draw:async (s, nick) => add({s, st:1, by:[nick || '지나가던 오타쿠', '', '']}),
  name:async (_, n, nick) => add({...job, st:2, n, by:['', nick || '지나가던 오타쿠', '']}),
  skill:async (_, k, e, f, nick) => add(fin({...job, k, e, f, by:['', '', nick || '지나가던 오타쿠']})),
  pull:async n => { if (S.t < n) throw err('no_ticket'); S.t -= n; const cards = Array.from({length:n}, () => { const g = roll(); return pick(CARDS.filter(c => c.g == g)); }); cards.forEach(c => S.own[c.id] = (S.own[c.id] || 0) + 1); save(); return {t:S.t, cards}; },
  dex:async (from = 0) => { const a = CARDS.filter(c => S.own[c.id]); return {total:a.length, cards:a.slice(from, from + 24).map(c => ({...c, x:S.own[c.id]}))}; },
  mine:async (from = 0) => ({total:S.mine.length, cards:S.mine.slice(from, from + 24)}),
  card:async id => CARDS.find(c => c.id == id) || null, report:async () => {}};
}
