(function(){
const c=document.getElementById('fx'),x=c.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W,H,D=1,pts=[],sy=0,mx=-9999,my=-9999,ripples=[],last=0,pulses=[],nextFire=0,run=true;
const LINK=100,MR=130,phone=()=>innerWidth<=600;
function mk(px,py,burst){const a=Math.random()*6.283,s=burst?.5+Math.random()*.9:.02+Math.random()*.07;
 return{x:px,y:py,a,s:burst?0:s,vx:Math.cos(a)*s,vy:Math.sin(a)*s,z:Math.random()*.8+.2,life:burst?1:0,glow:0,nb:[],dx:px,dy:py}}
let cls='';
function size(){D=Math.min(phone()?1.5:2,devicePixelRatio||1);W=innerWidth;H=innerHeight;c.width=W*D;c.height=H*D;x.setTransform(D,0,0,D,0,0);
 const k=W<=600?0:W<=1000?1:2;if(k+''===cls)return;cls=k+'';
 const N=[[38,40,6],[60,70,9],[100,110,14]][k];
 pts=Array.from({length:N[0]},()=>mk(Math.random()*W,Math.random()*H));
 dust=Array.from({length:N[1]},()=>({x:Math.random()*W,y:Math.random()*H,r:.4+Math.random()*.5,al:.15+Math.random()*.3,am:6+Math.random()*8,per:25+Math.random()*35,ph:Math.random()*6.283,cy:Math.random()<.2}));
 bokeh=Array.from({length:N[2]},()=>({x:Math.random()*W,y:Math.random()*H,r:6+Math.random()*16,al:.05+Math.random()*.08,am:20+Math.random()*20,per:40+Math.random()*50,ph:Math.random()*6.283,v:Math.random()<.5}))}
let dust=[],bokeh=[],rsz=0;
const spr=col=>{const o=document.createElement('canvas');o.width=o.height=64;const g=o.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba('+col+',1)');gr.addColorStop(.45,'rgba('+col+',.35)');gr.addColorStop(1,'rgba('+col+',0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return o};
const SP=[spr('77,225,255'),spr('155,140,255')];
size();addEventListener('resize',()=>{clearTimeout(rsz);rsz=setTimeout(()=>{size();if(reduce)draw(performance.now())},150)});
function fireNear(px,py,n,depth,snd){
 pts.map(p=>({p,d:Math.hypot(p.dx-px,p.dy-py)})).sort((a,b)=>a.d-b.d).slice(0,n).forEach(o=>{o.p.glow=1;o.p.nb.forEach(q=>pulses.push({a:o.p,b:q,t:0,depth,snd}))})}
function fire(p,depth,snd){p.glow=1;if(snd)dispatchEvent(new CustomEvent('neural',{detail:{kind:'spike',z:p.z}}));
 if(depth>0)p.nb.slice().sort(()=>Math.random()-.5).slice(0,2).forEach(q=>pulses.push({a:p,b:q,t:0,depth:depth-1,snd}))}
const prog=document.getElementById('prog');
addEventListener('scroll',()=>{sy=scrollY;if(prog){const m=document.documentElement.scrollHeight-innerHeight;prog.style.transform='scaleX('+(m>0?sy/m:0)+')'}},{passive:true});
let lm=0;
addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;const n=performance.now();if(n-lm>900&&!reduce){lm=n;fireNear(mx,my,1,2,e.pointerType!=='touch')}},{passive:true});
addEventListener('pointerleave',()=>{mx=my=-9999});
addEventListener('pointerdown',e=>{
 mx=e.clientX;my=e.clientY;ripples.push({x:mx,y:my,r:0});
 for(const p of pts){const dx=p.x-mx,dy=p.y-my,d=Math.hypot(dx,dy)||1;if(d<240){const f=(1-d/240)*2.2;p.vx+=dx/d*f;p.vy+=dy/d*f}}
 for(let i=0;i<4;i++)pts.push(mk(mx,my,true));
 fireNear(mx,my,4,4,true);dispatchEvent(new CustomEvent('neural',{detail:{kind:'click'}}));
 if(reduce)draw(performance.now())});
document.addEventListener('visibilitychange',()=>{run=!document.hidden;if(run&&!reduce){last=performance.now();requestAnimationFrame(draw)}});
function layer(arr,t,par,fn){for(const d of arr){const a=Math.sin(t/1000/d.per*6.283+d.ph)*d.am,b=Math.cos(t/1000/d.per*5+d.ph)*d.am*.6;const px=((d.x+a)%W+W)%W,py=(((d.y+b-sy*par)%H)+H)%H;fn(d,px,py)}}
function draw(t){
 if(!run)return;
 if(phone()&&!reduce&&t-last<33){requestAnimationFrame(draw);return}
 const dt=Math.min(2,(t-last)/16.7||1);last=t;
 x.clearRect(0,0,W,H);const off=sy*.15;
 layer(dust,t,.04,(d,px,py)=>{x.fillStyle=(d.cy?'rgba(77,225,255,':'rgba(159,180,216,')+(d.al*(.7+.3*Math.sin(t/1700+d.ph)))+')';x.beginPath();x.arc(px,py,d.r,0,6.283);x.fill()});
 for(let i=pts.length-1;i>=0;i--){const p=pts[i];
  if(p.life){p.life-=.0025*dt;if(p.life<=0){pts.splice(i,1);continue}}
  if(!reduce){p.x+=p.vx*dt;p.y+=p.vy*dt;
   const dx=p.x-mx,dy=(p.y-off*p.z)-my,d=Math.hypot(dx,dy);
   if(d<MR&&d>1){const f=(1-d/MR)*.08*dt;p.vx+=dx/d*f;p.vy+=dy/d*f}
   if(p.life){p.vx*=.94;p.vy*=.94}else{p.a+=(Math.random()-.5)*.004*dt;p.vx+=(Math.cos(p.a)*p.s-p.vx)*.03*dt;p.vy+=(Math.sin(p.a)*p.s-p.vy)*.03*dt}
   if(p.x<0)p.x+=W;else if(p.x>W)p.x-=W;
   if(p.y<-20)p.y+=H+40;else if(p.y>H+20)p.y-=H+40}}
 const P=pts.map(p=>{p.dx=p.x;p.dy=((p.y-off*p.z)%H+H)%H;p.nb.length=0;return{x:p.dx,y:p.dy,z:p.z,l:p.life||1,src:p}});
 x.lineWidth=.5;
 for(let i=0;i<P.length;i++){const a=P[i];
  for(let j=i+1;j<P.length;j++){const b=P[j],ex=a.x-b.x,ey=a.y-b.y,d2=ex*ex+ey*ey;
   if(d2<LINK*LINK){const d=Math.sqrt(d2);if(a.src.nb.length<3)a.src.nb.push(b.src);if(b.src.nb.length<3)b.src.nb.push(a.src);
    x.strokeStyle=`rgba(77,225,255,${.22*(1-d/LINK)*Math.min(a.l,b.l)})`;x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke()}}
  const dm=Math.hypot(a.x-mx,a.y-my);
  if(dm<MR){x.strokeStyle=`rgba(155,140,255,${.5*(1-dm/MR)})`;x.beginPath();x.moveTo(a.x,a.y);x.lineTo(mx,my);x.stroke()}}
 for(const a of P){const gl=a.src.glow,near=Math.hypot(a.x-mx,a.y-my)<MR;
  if(gl>.02){a.src.glow*=.965;x.fillStyle=`rgba(77,225,255,${gl*.16})`;x.beginPath();x.arc(a.x,a.y,3+gl*9,0,6.283);x.fill()}
  x.fillStyle=gl>.15?`rgba(235,252,255,${Math.min(1,.5+gl)})`:`rgba(${a.z>.55?'77,225,255':'155,140,255'},${Math.min(1,(.35+a.z*.6)+(near?.25:0))*a.l})`;
  x.beginPath();x.arc(a.x,a.y,.55+a.z*.9+(near?.5:0)+gl*1.2,0,6.283);x.fill()}
 if(!reduce&&t>nextFire&&pts.length){nextFire=t+2200+Math.random()*2500;fire(pts[Math.random()*pts.length|0],3,false)}
 for(let i=pulses.length-1;i>=0;i--){const u=pulses[i];u.t+=.012*dt;
  if(u.t>=1){pulses.splice(i,1);fire(u.b,u.depth,u.snd);continue}
  const ax=u.a.dx,ay=u.a.dy,bx=u.b.dx,by=u.b.dy,px=ax+(bx-ax)*u.t,py=ay+(by-ay)*u.t,t0=Math.max(0,u.t-.14),qx=ax+(bx-ax)*t0,qy=ay+(by-ay)*t0;
  const g=x.createLinearGradient(qx,qy,px,py);g.addColorStop(0,'rgba(155,140,255,0)');g.addColorStop(1,'rgba(235,252,255,.9)');
  x.strokeStyle=g;x.lineWidth=1;x.beginPath();x.moveTo(qx,qy);x.lineTo(px,py);x.stroke();x.lineWidth=.5;
  x.fillStyle='#effcff';x.beginPath();x.arc(px,py,1.1,0,6.283);x.fill()}
 layer(bokeh,t,.35,(d,px,py)=>{x.globalAlpha=d.al;x.drawImage(SP[d.v?1:0],px-d.r,py-d.r,d.r*2,d.r*2)});x.globalAlpha=1;
 for(let i=ripples.length-1;i>=0;i--){const r=ripples[i];r.r+=5*dt;
  if(r.r>260){ripples.splice(i,1);continue}
  x.strokeStyle=`rgba(77,225,255,${.4*(1-r.r/260)})`;x.lineWidth=.7;x.beginPath();x.arc(r.x,r.y,r.r,0,6.283);x.stroke();x.lineWidth=.5}
 if(!reduce)requestAnimationFrame(draw)}
requestAnimationFrame(draw);
const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&e.target.classList.add('on')),{threshold:.12});
function watch(){document.querySelectorAll('.rv:not(.w)').forEach(e=>{e.classList.add('w');io.observe(e)})}watch();
const links=[...document.querySelectorAll('nav a[href*="#"]')],secs=links.map(a=>document.getElementById(a.getAttribute('href').split('#')[1])).filter(Boolean);
if(secs.length)addEventListener('scroll',()=>{let cur=null;secs.forEach(s=>{if(s.getBoundingClientRect().top<innerHeight*.4)cur=s.id});links.forEach(a=>a.classList.toggle('on',a.getAttribute('href').endsWith('#'+cur)))},{passive:true});
const h=document.querySelector('.hero');
if(h&&!reduce)addEventListener('scroll',()=>{h.style.transform=`translateY(${scrollY*.22}px)`;h.style.opacity=Math.max(0,1-scrollY/650)},{passive:true});

document.querySelectorAll('.case').forEach(b=>b.addEventListener('click',()=>b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true')));
(function(){const els=document.querySelectorAll('.stat b[data-count]');if(!els.length)return;
 const run=e=>{const n=+e.dataset.count;if(reduce){e.textContent=n;return}let t0=null;const step=t=>{t0=t0||t;const p=Math.min(1,(t-t0)/1100);e.textContent=Math.round(n*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)};
 const o=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){run(x.target);x.target.parentNode.classList.add('on');o.unobserve(x.target)}}),{threshold:.6});els.forEach(e=>{o.observe(e);const c=e.parentNode;c.tabIndex=0;c.addEventListener('pointermove',ev=>{const r=c.getBoundingClientRect();c.style.setProperty('--mx',(ev.clientX-r.left)+'px');c.style.setProperty('--my',(ev.clientY-r.top)+'px')});const again=()=>{run(e);c.classList.toggle('open')};c.addEventListener('click',ev=>{if(ev.target.closest('.sdl')){if(c.classList.contains('open'))return;ev.preventDefault()}again()});c.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();again()}})})})();

document.querySelectorAll('form[data-w3]').forEach(f=>{const FC=window.FormCheck,t0=Date.now(),m=f.querySelector('.fs'),hc=f.querySelector('.h-captcha'),kind=f.dataset.kind||'contact',say=k=>{m.textContent=window.__t?window.__t(k):''};let human=false,busy=false;
if(hc)hc.style.display='none';
['pointerdown','keydown','touchstart','input','change','focusin'].forEach(ev=>f.addEventListener(ev,()=>{human=true},{passive:true}));
const hist=()=>{try{return JSON.parse(localStorage.getItem('fsub')||'[]').filter(x=>Date.now()-x[0]<36e5)}catch(x){return[]}};
f.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;say('');
const d=Object.fromEntries(new FormData(f).entries());['name','email','message'].forEach(k=>{if(typeof d[k]==='string')d[k]=d[k].trim()});const h=hist(),capOk=typeof window.hcaptcha!=='undefined'&&!!hc;
const v=FC.evaluate(d,{kind,human,elapsedMs:Date.now()-t0,recent:h.length,lastHashes:h.map(x=>x[1]),captchaAvailable:capOk,webdriver:navigator.webdriver===true,ua:navigator.userAgent});
if(v.action==='silent')return;
if(v.action==='block'){say(v.reason);return}
if(v.action==='captcha'){hc.style.display='';const cap=f.querySelector('[name="h-captcha-response"]');if(!cap||!cap.value){say('f_cap');return}}
const btn=f.querySelector('button[type=submit]');btn.disabled=true;busy=true;const tf=(u,o)=>{const c=new AbortController(),tm=setTimeout(()=>c.abort(),9000);return fetch(u,Object.assign({signal:c.signal},o)).finally(()=>clearTimeout(tm))};
const dom=FC.checkEmail(d.email).domain;if(dom&&await FC.domainCheck(dom,(u)=>fetch(u,{headers:{Accept:'application/dns-json'}}))==='nx'){btn.disabled=false;busy=false;say('f_nx');return}
const k=f.dataset.w3;let ok=false;
if(kind==='tester'){d.message='Pedido de teste do Almighty 24. Responsável adulto: sim.';d.subject='Teste Almighty 24'}
if(k&&k.indexOf('W3F_KEY')<0){try{const r=await tf('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(Object.assign({access_key:k},d))});ok=(await r.json()).success===true}catch(x){}}
if(!ok&&f.action.indexOf('FORMSPREE_ID')<0){try{const r=await tf(f.action,{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({name:d.name,email:d.email,message:d.message,app:d.app,_subject:d.subject})});ok=r.ok}catch(x){}}
btn.disabled=false;busy=false;
if(ok){try{localStorage.setItem('fsub',JSON.stringify(h.concat([[Date.now(),FC.hash(d.message||d.email)]])))}catch(x){}f.reset();say(kind==='tester'?'f_ok_t':'f_ok');if(kind==='tester'){const st=document.getElementById('tsteps');if(st)st.hidden=false}}
else say(k&&k.indexOf('W3F_KEY')<0?'f_err':'f_soon')})});
})();
