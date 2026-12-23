// 카드 그리기. 화면에 보이는 카드와 저장하는 이미지가 같은 paint() 를 씁니다.
// 그림은 [[색 번호, 굵기×10, x, y, x, y, …], …], 좌표는 0~500
const TAU=Math.PI*2,INK='#1d1a3a';
export const COL=[INK,'#ff3b4e','#ff9a1f','#ffd92e','#2fae55','#2f7bff','#8a5cff','#ff9ecb','#c98d52','#9aa3ad','#bfe6ff','#ffffff'];
export const G=['N','R','SR','SSR'];
export function strokes(x,s,ox,oy,z){x.save();x.beginPath();x.rect(ox,oy,z,z);x.clip();x.translate(ox,oy);x.scale(z/500,z/500);x.lineCap=x.lineJoin='round';
 for(const[c,w,...p]of s){x.strokeStyle=COL[c]||INK;x.lineWidth=w/2;x.beginPath();x.moveTo(p[0],p[1]);
  if(p.length<5)x.lineTo((p[2]??p[0])+.01,p[3]??p[1]);else{for(let i=2;i<p.length-2;i+=2)x.quadraticCurveTo(p[i],p[i+1],(p[i]+p[i+2])/2,(p[i+1]+p[i+3])/2);x.lineTo(p.at(-2),p.at(-1))}x.stroke()}x.restore()}
const rr=(x,a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r)};
function fit(x,t,f,sz,max){do x.font=f.replace('#',sz);while(x.measureText(t).width>max&&--sz>14);return sz}
function wrap(x,t,max){const o=[];let l='';for(const w of t.split(/(?<=\s)/)){if(x.measureText(l+w.trimEnd()).width<=max){l+=w;continue}if(l)o.push(l.trim());l='';for(const ch of w){if(x.measureText(l+ch).width>max){o.push(l);l=''}l+=ch}}if(l.trim())o.push(l.trim());return o}

const BF='800 #px Pretendard,sans-serif',HF='500 #px Pretendard,sans-serif',PF='700 #px Pretendard,sans-serif';
const holo=(x,a,b,c,d)=>{const q=x.createLinearGradient(a,b,c,d);['#ffc4e1','#ffe3b8','#d9f7d6','#bfe9ff','#d6ccff','#ffc4e1','#ffe3b8','#c9f5e6','#c6dcff','#e3ccff'].forEach((k,i)=>q.addColorStop(i/9,k));return q};
function paint(x,c){const g=c.g,I='#17294d';x.save();rr(x,0,0,700,1060,44);x.clip();
 x.fillStyle=g=='SSR'?holo(x,0,0,700,1060):{N:'#e6e9ee',R:'#c4e0fb',SR:'#ffe39a'}[g]||'#eef3f8';x.fillRect(0,0,700,1060);
 if(g=='SSR'||g=='SR'){x.fillStyle='#ffffff66';for(const[a,w]of[[120,90],[250,26],[560,150]]){x.beginPath();x.moveTo(a+300,0);x.lineTo(a+300+w,0);x.lineTo(a-200+w,1060);x.lineTo(a-200,1060);x.fill()}}
 x.fillStyle='#fff';rr(x,34,34,632,632,26);x.fill();x.save();rr(x,34,34,632,632,26);x.clip();strokes(x,c.s,34,34,632);x.restore();
 // 등급 스티커
 if(g){x.save();x.translate(g=='SSR'?560:584,644);x.rotate(-.13);x.scale(1.3,1.3);x.font=BF.replace('#',58);const w=x.measureText(g).width+56;rr(x,-w/2,-46,w,92,46);x.fillStyle='#fff';x.fill();rr(x,-w/2+8,-38,w-16,76,38);x.fillStyle={N:'#7d8896',R:'#1f7fe0',SR:'#d99200',SSR:'#ef4f8f'}[g];x.fill();x.fillStyle='#fff';x.textAlign='center';x.fillText(g,0,21);x.restore()}
 x.textAlign='center';x.fillStyle=I;
 if(c.n||g){const n=c.n||'이름을 기다리는 중',z=fit(x,n,BF,54,610);x.globalAlpha=c.n?1:.5;x.fillText(n,350,768);x.globalAlpha=1}else{x.font=PF.replace('#',34);x.globalAlpha=.55;x.fillText('이름 자리',350,764);x.globalAlpha=1}
 const para=(s,y,h)=>{let z=29,l;do{x.font=HF.replace('#',z);l=wrap(x,s,590)}while(l.length>2&&--z>19);x.fillStyle=I;l.forEach((k,i)=>x.fillText(k,350,y+i*h))};
 if(c.k){x.fillStyle=I;fit(x,c.k,PF,30,600);x.fillText(c.k,350,820);para(c.e,860,35);x.font=PF.replace('#',22);const w=x.measureText('2027 운세').width+30;x.fillStyle='#ffffffc0';rr(x,350-w/2,912,w,36,18);x.fill();x.fillStyle=I;x.fillText('2027 운세',350,938);para(c.f,978,33)}
 else{x.font=PF.replace('#',30);x.globalAlpha=.55;x.fillText('스킬과 운세 자리',350,900);x.globalAlpha=1}
 credit(x,c,I,1040,18,'center',350);x.lineWidth=2;x.strokeStyle='#17294d1f';rr(x,1,1,698,1058,43);x.stroke();x.restore()}
const BG=(x,w,h)=>{const q=x.createLinearGradient(0,0,w*.3,h);q.addColorStop(0,'#5cbcff');q.addColorStop(1,'#e2f5ff');x.fillStyle=q;x.fillRect(0,0,w,h);x.fillStyle='#ffffff4d';x.beginPath();x.moveTo(w*.5,h);x.lineTo(w*.72,0);x.lineTo(w*.95,0);x.lineTo(w*.73,h);x.fill()},TI='#17294d';
function credit(x,c,col,y,sz,al,px){if(!c.seed&&!c.by)return;x.textAlign=al;x.fillStyle=col;const t=c.seed?(c.by?.[1]||c.by?.[2]?'견본에 손댄 사람   '+c.by.filter(Boolean).join('   '):'운영자가 넣은 견본 카드'):['그림','이름','스킬'].map((r,i)=>c.by[i]?r+' '+c.by[i]:'').filter(Boolean).join('   ');fit(x,t,HF,sz,620);x.fillText(t,px,y)}
export const loaded=c=>document.fonts?Promise.all([[BF,(c.n||'')+(c.k||'')+'NRS2027 이름을 기다리는 중'],[HF,(c.e||'')+(c.f||'')+'그림이름스킬운영자가넣은견본카드에손댄사람 '],[PF,(c.by||[]).join('')+'그림이름스킬과운세자리운영자가넣은견본카드에손댄사람 2027NRS'+(c.k||'')]].map(([f,t])=>document.fonts.load(f.replace('#',40),t||' '))).catch(()=>{}):Promise.resolve();
export function put(cv,c){const go=()=>{const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.scale(cv.width/700,cv.width/700);paint(x,c)};go();loaded(c).then(go);cv.setAttribute('role','img');cv.setAttribute('aria-label',[c.g,c.n,c.k&&'스킬 '+c.k+'. '+c.e,c.f&&'운세. '+c.f].filter(Boolean).join(', ')||'이름 없는 그림')}
export const mk=(c,w=560)=>{const v=document.createElement('canvas');v.className='card';v.width=w;v.height=Math.round(w*1060/700);put(v,c);return v};
export const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};

// 카드 1장 또는 여러 장을 한 이미지로
export async function shot(list){await Promise.all(list.map(loaded));const one=list.length==1,cols=one?1:Math.min(5,list.length),rows=Math.ceil(list.length/cols),w=one?840:330,h=w*1060/700,gp=one?0:22,pad=one?120:50,cv=document.createElement('canvas');
 cv.width=cols*w+(cols-1)*gp+pad*2;cv.height=rows*h+(rows-1)*gp+pad+184;const x=cv.getContext('2d');BG(x,cv.width,cv.height);
 list.forEach((c,i)=>{x.save();x.translate(pad+(i%cols)*(w+gp),pad+(i/cols|0)*(h+gp));x.scale(w/700,w/700);paint(x,c);x.restore()});
 await document.fonts?.load(BF.replace('#',60),'이게 왜 SSR').catch(()=>{});await document.fonts?.load(PF.replace('#',30),location.host).catch(()=>{});x.fillStyle=TI;x.textAlign='center';x.font=BF.replace('#',72);x.fillText('이게 왜 SSR',cv.width/2,cv.height-66);x.font=PF.replace('#',28);x.fillText(location.host+location.pathname.replace(/(index\.html|\/)$/,''),cv.width/2,cv.height-22);
 const blob=await new Promise(r=>cv.toBlob(r,'image/png'));return blob}
