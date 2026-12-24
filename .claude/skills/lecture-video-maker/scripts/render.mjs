// node render.mjs check DIR [scene ids]   finished-slide stills in build/chk plus layout warnings (works before any voice exists)
// node render.mjs film DIR [i n]          film each scene that changed; i n = this is worker i of n
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import os from 'os';import crypto from 'crypto';import {execFileSync,execSync} from 'child_process';import {fileURLToPath,pathToFileURL} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)),[,,cmd,dir,...rest]=process.argv,P=path.resolve(dir),B=path.join(P,'build');
let pw;for(const r of [execSync('npm root -g').toString().trim(),path.join(process.env.LECTURE_CACHE||path.join(os.homedir(),'.cache/lecture-video'),'node_modules')]){try{pw=createRequire(r+'/')('playwright');break}catch{}}
const b=await pw.chromium.launch(),p=await b.newPage({viewport:{width:1920,height:1080}});await p.goto(pathToFileURL(path.join(here,'deck.html')).href);await p.addScriptTag({path:path.join(P,'slides.js')});
const load=(id,c)=>p.evaluate(([i,c])=>{const v=load(i,c);render(9999);return document.fonts.ready.then(()=>v)},[id,c]);
if(cmd==='check'){
 const S=[];for(const l of fs.readFileSync(path.join(P,'script.txt'),'utf8').split('\n')){if(l.startsWith('# '))S.push({id:l.slice(2).split('|')[0].trim(),c:[]});else if(l.trim())S.at(-1).c.push(l.match(/^\s*\[(.*?)\]/)[1].replace(/;?\s*pause [\d.]+/,''))}
 fs.mkdirSync(path.join(B,'chk'),{recursive:true});let bad=0;
 for(const s of S){if(rest.length&&!rest.includes(s.id))continue;try{await load(s.id,s.c.map((x,i)=>({t:i*5,s:x})));for(const w of await p.evaluate(()=>lint()))console.log(`${s.id}: ${w}`);await p.screenshot({path:path.join(B,'chk',s.id+'.jpg'),type:'jpeg',quality:85})}catch(e){bad++;console.log('ERROR',String(e).split('\n')[0])}}
 console.log(bad?`${bad} scenes failed`:'all scenes drawn, stills in build/chk');
}else{
 const [w,n]=rest.length>1?rest.map(Number):[0,1],S=JSON.parse(fs.readFileSync(path.join(B,'tl.json')));fs.mkdirSync(path.join(B,'out'),{recursive:true});const eng=fs.readFileSync(path.join(here,'engine.js'),'utf8');
 for(let k=w;k<S.length;k+=n){const s=S[k],o=path.join(B,'out',s.id),h=crypto.createHash('sha1').update(eng+await p.evaluate(i=>sceneSrc(i),s.id)+JSON.stringify([s.cs,s.N])).digest('hex');
  if(fs.existsSync(o+'.mp4')&&fs.existsSync(o+'.sha')&&fs.readFileSync(o+'.sha','utf8')===h)continue;
  const iv=await load(s.id,s.cs);await p.screenshot();const need=new Set([0]);iv.forEach(([a,z])=>{for(let f=Math.floor(a*30);f<=Math.ceil(z*30)+1&&f<s.N;f++)need.add(f)});const F=[...need].sort((a,b)=>a-b);
  // only frames in motion are captured; ffmpeg holds each still until the next change
  const d=path.join(B,'fr',s.id);fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});let L='';
  for(let i=0;i<F.length;i++){await p.evaluate(t=>render(t),F[i]/30);await p.screenshot({path:`${d}/${F[i]}.jpg`,type:'jpeg',quality:92});L+=`file '${F[i]}.jpg'\nduration ${(((F[i+1]??s.N)-F[i])/30).toFixed(6)}\n`}
  fs.writeFileSync(`${d}/l.txt`,L+`file '${F.at(-1)}.jpg'\n`);
  execFileSync('ffmpeg',['-v','error','-y','-f','concat','-i',`${d}/l.txt`,'-vf','fps=30,tpad=stop_mode=clone:stop=200,scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-frames:v',''+s.N,'-c:v','libx264','-preset','veryfast','-crf','18','-g','150','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-video_track_timescale','30000',o+'.tmp.mp4'],{stdio:'inherit'});
  fs.renameSync(o+'.tmp.mp4',o+'.mp4');fs.writeFileSync(o+'.sha',h);fs.rmSync(d,{recursive:true});console.log(s.id,s.N)}
 console.log(`film worker ${w} done`);
}
await b.close();
