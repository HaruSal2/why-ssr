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
const BF='400 #px "Bagel Fat One","IBM Plex Sans KR",sans-serif',HF='700 #px Gaegu,"IBM Plex Sans KR",sans-serif',PF='700 #px "IBM Plex Sans KR",sans-serif';
const star=(x,a,b,r)=>{x.beginPath();for(let i=0;i<8;i++){const q=i%2?r*.28:r,k=i*Math.PI/4;x.lineTo(a+Math.cos(k)*q,b+Math.sin(k)*q)}x.fill()};
function paint(x,c){ // 700×1060 좌표
 const g=c.g;x.save();rr(x,0,0,700,1060,36);x.clip();
 let b;if(!g)b='#d9d4ea';else if(g=='N')b='#cdc5b6';
 else if(g=='R'){b=x.createLinearGradient(0,0,700,1060);b.addColorStop(0,'#a5dcff');b.addColorStop(.5,'#4a9dff');b.addColorStop(1,'#8fd0ff')}
 else if(g=='SR'){b=x.createLinearGradient(0,0,700,1060);['#fff0a8','#f5b51b','#fff3bd','#e29a08','#ffe07a'].forEach((k,i)=>b.addColorStop(i/4,k))}
 else{b=x.createConicGradient(.4,350,450);['#ff6fae','#ffc05c','#fff27a','#7ff0b6','#6bcfff','#b39bff','#ff6fae','#ffc05c','#fff27a','#7ff0b6','#6bcfff','#b39bff','#ff6fae'].forEach((k,i)=>b.addColorStop(i/12,k))}
 x.fillStyle=b;x.fillRect(0,0,700,1060);
 if(g=='SSR'||g=='SR'){x.fillStyle='#ffffff55';for(let i=0;i<24;i++){const k=i*TAU/24;x.beginPath();x.moveTo(350,450);x.lineTo(350+Math.cos(k)*900,450+Math.sin(k)*900);x.lineTo(350+Math.cos(k+.11)*900,450+Math.sin(k+.11)*900);x.fill()}}
 x.strokeStyle=g=='SSR'?'#fff':'#1d155222';x.lineWidth=g=='SSR'?12:8;rr(x,10,10,680,1040,28);x.stroke();
 // 그림
 x.fillStyle='#fff';rr(x,40,142,620,620,14);x.fill();x.save();rr(x,40,142,620,620,14);x.clip();strokes(x,c.s,40,142,620);x.restore();
 x.lineWidth=g=='SSR'?14:8;x.strokeStyle=g=='SSR'?'#c98a00':INK;rr(x,40,142,620,620,14);x.stroke();
 if(g=='SSR'){x.lineWidth=5;x.strokeStyle='#ffeaa0';x.stroke()}
 // 이름
 const slot=(y,h,t)=>{x.setLineDash([14,12]);x.lineWidth=5;x.strokeStyle='#7d74b0';rr(x,40,y,620,h,16);x.stroke();x.setLineDash([]);x.fillStyle='#5b5293';x.font=PF.replace('#',30);x.textAlign='center';x.fillText(t,350,y+h/2+11)};
 x.textBaseline='alphabetic';
 if(c.n||c.g){x.fillStyle='#fffdf4';rr(x,40,34,620,92,16);x.fill();x.strokeStyle=INK;x.lineWidth=5;x.stroke();
  x.font=BF.replace('#',58);const gw=x.measureText(g).width;x.textAlign='left';x.lineJoin='round';
  x.strokeStyle=INK;x.lineWidth=16;x.strokeText(g,54,101);x.fillStyle={N:'#fff',R:'#8fd0ff',SR:'#ffd84d',SSR:'#ff5fa2'}[g];x.fillText(g,54,101);
  const nx=54+gw+26,t=c.n||'이름을 기다리는 중';x.fillStyle=c.n?INK:'#5b5293';const z=fit(x,t,BF,46,640-nx);x.fillText(t,nx,80+z*.36)}
 else slot(34,92,'이름 자리');
 // 스킬·운세
 if(c.k){x.fillStyle='#fffdf4';rr(x,40,780,620,226,16);x.fill();x.strokeStyle=INK;x.lineWidth=5;x.stroke();x.textAlign='left';
  const tag=(t,y,col)=>{x.font=PF.replace('#',22);const w=x.measureText(t).width+24;x.fillStyle=col;rr(x,58,y-25,w,34,8);x.fill();x.fillStyle='#fff';x.fillText(t,70,y);return 58+w+12};
  const para=(t,y,z,h,max=584)=>{let l;do{x.font=HF.replace('#',z);l=wrap(x,t,max)}while((l.length>2||l.length==2&&z>27)&&--z>18);x.fillStyle=INK;l.forEach((s,i)=>x.fillText(s,58,y+i*h));return l.length};
  const kx=tag('스킬',822,'#2b1f7a');x.fillStyle=INK;fit(x,c.k,BF,32,640-kx);x.fillText(c.k,kx,824);
  para(c.e,859,34,28);x.fillStyle='#1d155222';x.fillRect(58,900,584,3);
  tag('2027 운세',934,'#e01348');para(c.f,968,34,27)}
 else slot(780,226,'스킬과 운세 자리');
 // 만든 사람
 if(c.seed||c.by){x.textAlign='center';x.fillStyle=INK;const t=c.seed?(c.by?.[1]||c.by?.[2]?'견본에 손댄 사람   '+c.by.filter(Boolean).join('   '):'운영자가 넣은 견본 카드'):['그림','이름','스킬'].map((r,i)=>c.by[i]?r+' '+c.by[i]:'').filter(Boolean).join('   ');fit(x,t,PF,22,620);x.fillText(t,350,1034)}
 if(g=='SSR'){x.fillStyle='#fff';star(x,664,140,34);star(x,36,770,30);star(x,646,1016,22);star(x,30,28,20)}
 x.restore()}
export const loaded=c=>document.fonts?Promise.all([[BF,(c.n||'')+(c.k||'')+'NRS이름을 기다리는 중'],[HF,(c.e||'')+(c.f||'')],[PF,(c.by||[]).join('')+'그림이름스킬과운세자리운영자가넣은견본카드에손댄사람 2027']].map(([f,t])=>document.fonts.load(f.replace('#',40),t||' '))).catch(()=>{}):Promise.resolve();
export function put(cv,c){const go=()=>{const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.scale(cv.width/700,cv.width/700);paint(x,c)};go();loaded(c).then(go);cv.setAttribute('role','img');cv.setAttribute('aria-label',[c.g,c.n,c.k&&'스킬 '+c.k+'. '+c.e,c.f&&'운세. '+c.f].filter(Boolean).join(', ')||'이름 없는 그림')}
export const mk=(c,w=560)=>{const v=document.createElement('canvas');v.className='card';v.width=w;v.height=Math.round(w*1060/700);put(v,c);return v};
export const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};

// 카드 1장 또는 여러 장을 한 이미지로
export async function shot(list){await Promise.all(list.map(loaded));const one=list.length==1,cols=one?1:Math.min(5,list.length),rows=Math.ceil(list.length/cols),w=one?840:330,h=w*1060/700,gp=one?0:22,pad=one?120:50,cv=document.createElement('canvas');
 cv.width=cols*w+(cols-1)*gp+pad*2;cv.height=rows*h+(rows-1)*gp+pad+150;const x=cv.getContext('2d');x.fillStyle='#ffd92e';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='#ffcf0a';for(let i=0;i<20;i++){const k=i*TAU/20,m=cv.width/2,n=cv.height/2;x.beginPath();x.moveTo(m,n);x.lineTo(m+Math.cos(k)*3000,n+Math.sin(k)*3000);x.lineTo(m+Math.cos(k+.157)*3000,n+Math.sin(k+.157)*3000);x.fill()}
 list.forEach((c,i)=>{x.save();x.translate(pad+(i%cols)*(w+gp),pad+(i/cols|0)*(h+gp));x.scale(w/700,w/700);paint(x,c);x.restore()});
 await document.fonts?.load(BF.replace('#',60),'이게 왜 SSR').catch(()=>{});await document.fonts?.load(PF.replace('#',30),location.host).catch(()=>{});x.fillStyle='#1d1552';x.textAlign='center';x.font=BF.replace('#',72);x.fillText('이게 왜 SSR',cv.width/2,cv.height-66);x.font=PF.replace('#',28);x.fillText(location.host+location.pathname.replace(/(index\.html|\/)$/,''),cv.width/2,cv.height-22);
 const blob=await new Promise(r=>cv.toBlob(r,'image/png'));return blob}
