const NS='http://www.w3.org/2000/svg',INK='#C8321A',BL='#1D5C9E',TX='#15212F',GR='#5B6B7D',GN='#1E7A5A',FILL='#DCE8F5';
const st=document.getElementById('st'),dot=document.getElementById('dot');
let svg,E,A;
function el(tag,at,par){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);(par||svg).appendChild(e);return e}
const reg=(id,o,ax,ay)=>{(E[id]=E[id]||[]).push(o);if(ax!==undefined&&!A[id])A[id]=[ax,ay]};
const g={
 p(id,x,y,html,o={}){const d=document.createElement('div');d.className='t '+(o.c||'');d.innerHTML=html;const s=o.s||34;
  d.style.cssText=`left:${x}px;top:${y}px;font-size:${s}px;${o.w?`width:${o.w}px;`:'white-space:pre;'}color:${o.f||TX};font-weight:${o.b||400};text-align:${o.a||'left'};`;
  if(o.a==='center'&&!o.w)d.style.transform='translateX(-50%)';d.dataset.tf=d.style.transform;st.appendChild(d);
  reg(id,{k:'fade',e:d,d:.45},x-34,y+s*.68);return d},
 ink(id,x,y,html,o={}){const s=o.s||42,d=document.createElement('div');d.className='t k';d.innerHTML=html;
  d.style.cssText=`left:${x}px;top:${y}px;font-size:${s}px;${o.w?`width:${o.w}px;`:'white-space:pre;'}`;d.dataset.tf='';
  if(o.r){d.style.transform=d.dataset.tf=`rotate(${o.r}deg)`}
  st.appendChild(d);const n=d.textContent.length;reg(id,{k:'wipe',e:d,d:Math.min(1.8,.35+n*.028)},x-30,y+s*.7)},
 path(id,d,o={}){const q=el('path',{d,fill:'none',stroke:o.c||TX,'stroke-width':o.w||3,'stroke-linecap':'round','stroke-linejoin':'round',pathLength:1});
  if(o.dash){q.removeAttribute('pathLength');q.setAttribute('stroke-dasharray',o.dash);q.setAttribute('stroke-linecap','butt');reg(id,{k:'fade',e:q,d:.45})}
  else reg(id,{k:'draw',e:q,d:o.d||.8})},
 fill(id,d,o={}){reg(id,{k:'fade',e:el('path',{d,fill:o.f||FILL,stroke:o.c||'none','stroke-width':o.w||0}),d:.5})},
 box(id,x,y,w,h,lab,o={}){const G=el('g',{});let r;
  if(o.tri)r=el('path',{d:`M${x},${y}L${x+w},${y+h/2}L${x},${y+h}Z`,fill:FILL,stroke:BL,'stroke-width':3,'stroke-linejoin':'round'},G);
  else r=el('rect',{x,y,width:w,height:h,rx:8,fill:FILL,stroke:BL,'stroke-width':3},G);
  const L=lab.split('\n'),s=o.s||30,ts=[];L.forEach((t,i)=>{const e=el('text',{x:x+(o.tri?w*.37:w/2),y:y+h/2+(i-(L.length-1)/2)*s*1.2+s*.35,'text-anchor':'middle','font-size':s,'font-weight':600,fill:TX},G);e.textContent=t;ts.push(e)});
  reg(id,{k:'fade',e:G,d:.4,r,ts},x+w*(o.tri?.3:.5),y+h-(o.tri?h*.24:16))},
 arr(id,pts,o={}){const c=o.c||TX;const d='M'+pts.map(p=>p.join(',')).join('L');this.path(id,d,{c,w:o.w||3,d:.4});
  const [a,b]=pts.slice(-2),t=Math.atan2(b[1]-a[1],b[0]-a[0]),n=o.n||16,q=(r)=>`${b[0]-n*Math.cos(t+r)},${b[1]-n*Math.sin(t+r)}`;
  reg(id,{k:'late',e:el('path',{d:`M${b[0]},${b[1]}L${q(.42)}L${q(-.42)}Z`,fill:c,stroke:c}),d:.45})},
 ring(id,x,y,w,h){const cx=x+w/2,cy=y+h/2,a=w/2,b=h/2;let d='';for(let i=0;i<=40;i++){const t=-2.2+i/40*6.75,k=1+.05*(i/40)+.012*Math.sin(3*t);d+=(i?'L':'M')+(cx+a*k*Math.cos(t)).toFixed(1)+','+(cy+b*k*Math.sin(t)).toFixed(1)}this.path(id,d,{c:INK,w:5,d:.8})},
 under(id,x,y,w){this.path(id,`M${x},${y}C${x+w*.3},${y-7} ${x+w*.6},${y+6} ${x+w},${y-4}`,{c:INK,w:5,d:.5})},
 stage(id,x,y,w,h,lab,ly,lx){this.path(id,`M${x},${y}h${w}v${h}h${-w}Z`,{c:GR,w:2.5,dash:'10 8'});svg.prepend(svg.lastChild);this.p(id,lx||x+w/2,ly||y+h-52,lab,{s:28,f:GR,a:'center'})},
};
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,gs=()=>(rnd()+rnd()+rnd()+rnd()-2);
const fn=(f,x0,x1,n=200)=>{let d='';for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;d+=(i?'L':'M')+x.toFixed(1)+','+f(x,i/n).toFixed(1)}return d};
const ant=(id,x,y0,y1)=>{g.path(id,`M${x},${y0}V${y1}`,{d:.3});g.fill(id,`M${x-26},${y1-4}h52l-26,38Z`,{f:TX});A[id]=[x+44,y1+14]};
// Slides are defined by the project's slides.js: D[sceneId]=[title, chainIndex or -1, function that draws]
const D={};let CHAIN=[];
function chain(a){const w=CHAIN.map(t=>t.length*13+24);let x=1820-w.reduce((p,q)=>p+q,0)-20*(CHAIN.length-1);CHAIN.forEach((t,i)=>{const on=i===a;el('rect',{x,y:78,width:w[i],height:42,rx:6,fill:on?BL:'none',stroke:on?BL:'#A9B7C6','stroke-width':2});const e=el('text',{x:x+w[i]/2,y:107,'text-anchor':'middle','font-size':22,'font-weight':600,fill:on?'#fff':GR});e.textContent=t;x+=w[i];if(i<CHAIN.length-1){el('path',{d:`M${x},99h20`,stroke:'#A9B7C6','stroke-width':2});x+=20}})}
let cues=[],title;
// cues: [{t, s:"show a,b; hl c; pt d"}]
window.load=(id,cs)=>{st.innerHTML='';svg=el('svg',{width:1920,height:1080,'font-family':'LF'},st);E={};A={};seed=7;if(!D[id])throw 'slides.js has no scene '+id;const [t,a,f]=D[id];title=null;if(t){title=document.createElement('div');title.className='t';title.style.cssText='left:140px;top:66px;font-size:52px;font-weight:700;white-space:pre';title.textContent=t;st.appendChild(title)}if(a>=0)chain(a);f();
 const T={},hl=[],pt=[],iv=[[0,.35]],used=new Set();cs.forEach(c=>c.s.split(';').map(x=>x.trim()).filter(Boolean).forEach(q=>{const [v,...r]=q.split(' '),ids=r.join('').split(',').filter(Boolean);
  if(v==='show')ids.forEach((i,k)=>{if(!E[i])throw id+': no '+i;T[i]=c.t+Math.min(k*.12,1.2);used.add(i);E[i].forEach(o=>iv.push([T[i],T[i]+o.d]))});
  if(v==='hl'){ids.forEach(i=>{if(!E[i])throw id+': hl '+i});hl.push([c.t,ids]);iv.push([c.t,c.t+.3])}
  if(v==='pt'){const n=ids[0];if(n!=='off'&&!A[n])throw id+': pt '+n;pt.push([c.t,n==='off'?null:A[n]]);iv.push([c.t,c.t+.6])}}));
 const miss=Object.keys(E).filter(i=>!used.has(i));if(miss.length)throw id+': unused '+miss;cues={T,hl,pt};return iv};
const ez=u=>u<=0?0:u>=1?1:1-(1-u)**3,io=u=>u<=0?0:u>=1?1:u*u*(3-2*u),mix=(a,b,u)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-u)+parseInt(b.substr(i,2),16)*u).toString(16).padStart(2,'0')).join('');
window.render=t=>{if(title)title.style.opacity=ez(t/.35);for(const i in E)E[i].forEach(o=>{const u=(t-cues.T[i])/o.d;
  if(o.k==='fade'){o.e.style.opacity=ez(u);if(o.e.tagName==='DIV')o.e.style.transform=(o.e.dataset.tf||'')+` translateY(${(1-ez(u))*10}px)`}
  else if(o.k==='late')o.e.style.opacity=ez((u-.6)/.4);
  else if(o.k==='wipe'){o.e.style.opacity=u>0?1:0;o.e.style.clipPath=`inset(-20% ${(1-Math.min(1,Math.max(0,u)))*104-4}% -20% -5%)`}
  else{const v=io(u);o.e.style.opacity=u>0?1:0;o.e.setAttribute('stroke-dasharray',v>=1?'none':`${v} 2`)}
  if(o.r){let a=[],b=[],h0=0;for(const [q,ids] of cues.hl)if(q<=t){b=a;a=ids;h0=q}const k=ez((t-h0)/.3),m=(b.includes(i)?1-k:0)+(a.includes(i)?k:0),z=Math.min(1,m);o.r.setAttribute('fill',mix(FILL,'#1D5C9E',z));o.ts.forEach(x=>x.setAttribute('fill',mix(TX,'#FFFFFF',z)))}});
 let p=null,c=null,q0=0;for(const [q,a] of cues.pt)if(q<=t){p=c;c=a;q0=q}const u=io((t-q0)/.55);if(!c&&!p)dot.style.opacity=0;else{const a=c||p,b=p||[a[0]+90,a[1]+90];const x=c?b[0]+(a[0]-b[0])*u:a[0],y=c?b[1]+(a[1]-b[1])*u:a[1];dot.style.left=x-13+'px';dot.style.top=y-13+'px';dot.style.opacity=c?(p?1:u):1-u}};

window.sceneSrc=id=>String(D[id])+JSON.stringify(CHAIN);
// Layout warnings for the finished slide: text off the frame, or text on top of text.
window.lint=()=>{const T=[...st.querySelectorAll('.t'),...svg.querySelectorAll('text')].map(e=>{const r=document.createRange();r.selectNodeContents(e);const b=r.getBoundingClientRect();return{s:e.textContent.replace(/\s+/g,' ').slice(0,34),l:b.left,r:b.right,t:b.top+b.height*.12,b:b.bottom-b.height*.12}}).filter(b=>b.s);
 const W=[];T.forEach((a,i)=>{if(a.l<30||a.r>1890||a.t<20||a.b>1000)W.push(`near or past the edge: "${a.s}"`);T.slice(i+1).forEach(c=>{if(Math.min(a.r,c.r)-Math.max(a.l,c.l)>3&&Math.min(a.b,c.b)-Math.max(a.t,c.t)>3)W.push(`overlap: "${a.s}" / "${c.s}"`)})});return W};
