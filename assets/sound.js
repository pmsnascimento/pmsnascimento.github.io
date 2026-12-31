(function(){
let ac=null,on=false,bus=null;
const btn=document.getElementById('snd');
on=true;try{on=localStorage.getItem('snd')!=='0'}catch(e){}
function ctx(){
 if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ac=new C();
  const len=ac.sampleRate*2.2|0,ir=ac.createBuffer(2,len,ac.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)}
  const conv=ac.createConvolver();conv.buffer=ir;
  const dry=ac.createGain(),wet=ac.createGain(),out=ac.createDynamicsCompressor();
  dry.gain.value=.7;wet.gain.value=.5;
  bus=ac.createGain();bus.connect(dry);bus.connect(conv);conv.connect(wet);dry.connect(out);wet.connect(out);out.connect(ac.destination)}
 if(ac.state==='suspended')ac.resume();return ac}
// Binaural pair: left ear f, right ear f+beat, soft attack, long release.
function pair(f,beat,att,hold,rel,vol){
 const a=ctx();if(!a||!on)return;const t=a.currentTime,g=a.createGain();
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.setValueAtTime(vol,t+att+hold);g.gain.exponentialRampToValueAtTime(.0001,t+att+hold+rel);
 [[f,-1],[f+beat,1]].forEach(([fr,pan])=>{const o=a.createOscillator(),p=a.createStereoPanner();
  o.type='sine';o.frequency.value=fr;p.pan.value=pan;o.connect(p);p.connect(g);o.start(t);o.stop(t+att+hold+rel+.05)});
 g.connect(bus)}
function air(dur,f1,f2,vol){
 const a=ctx();if(!a||!on)return;const t=a.currentTime,len=a.sampleRate*dur|0,b=a.createBuffer(1,len,a.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
 const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),p=a.createStereoPanner();
 s.buffer=b;f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(f1,t);f.frequency.exponentialRampToValueAtTime(f2,t+dur);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+dur*.4);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 p.pan.setValueAtTime(-.8,t);p.pan.linearRampToValueAtTime(.8,t+dur);
 s.connect(f);f.connect(g);g.connect(p);p.connect(bus);s.start(t);s.stop(t+dur)}
const SCALE=[0,3,7,10,14,17];
let lastS=0,burst=0,burstT=0;
function note(z){
 if(!on)return;const n=performance.now();
 if(n-burstT>1500)burst=0;burstT=n;if(n-lastS<400||burst>3)return;lastS=n;burst++;
 const f=110*Math.pow(2,SCALE[z*6|0]/12);
 pair(f,4+z*2,.08,.04,1.6,.02)}
function zap(){air(.7,150,900,.025);pair(55,6,.15,.1,1.6,.07);pair(110,4,.2,.05,1.4,.02)}
addEventListener('neural',e=>{if(e.detail.kind==='spike')note(e.detail.z);else zap()});
const S={
 hover:()=>pair(262,3,.03,0,.35,.004),
 pop:()=>{pair(196,4,.03,.02,.5,.018);air(.25,400,900,.008)},
 on:()=>{air(1.1,120,900,.03);pair(73.4,5,.4,.1,1.6,.04);pair(110,5,.5,.1,1.5,.02)}};
function ui(){if(btn)btn.setAttribute('aria-pressed',on)}
ui();
btn&&btn.addEventListener('click',e=>{e.stopPropagation();on=!on;try{localStorage.setItem('snd',on?'1':'0')}catch(x){}ui();if(on)S.on()});
let lh=0;
document.addEventListener('pointerover',e=>{if(!on||e.pointerType==='touch')return;const el=e.target.closest('a,button,.card');const n=performance.now();if(el&&n-lh>160){lh=n;S.hover()}});
document.addEventListener('pointerdown',e=>{if(!on||btn.contains(e.target)||(mbtn&&mbtn.contains(e.target)))return;if(e.target.closest('a,button,.card'))S.pop()});


// ---- Abertura estilo HUD (sintetizada, uma vez por visita) ----
function hud(){
 const a=ctx();if(!a||!on)return;const t=a.currentTime;
 // grave que sobe
 const sub=a.createOscillator(),sg=a.createGain();sub.type='sine';sub.frequency.setValueAtTime(55,t);sub.frequency.exponentialRampToValueAtTime(110,t+.7);
 sg.gain.setValueAtTime(0,t);sg.gain.linearRampToValueAtTime(.08,t+.45);sg.gain.exponentialRampToValueAtTime(.0001,t+1.5);sub.connect(sg);sg.connect(bus);sub.start(t);sub.stop(t+1.6);
 air(.9,120,1800,.035);
 [[.42,293.7],[.54,440],[.68,587.3]].forEach(([d,f])=>setTimeout(()=>{const x=ctx();if(!x||!on)return;const n=x.currentTime,o=x.createOscillator(),g=x.createGain(),p=x.createStereoPanner();
  o.type='sine';o.frequency.value=f;p.pan.value=f>1500?.6:f>1000?-.5:0;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.025,n+.012);g.gain.exponentialRampToValueAtTime(.0001,n+.5);
  o.connect(p);p.connect(g);g.connect(bus);o.start(n);o.stop(n+.55)},d*1000));
 setTimeout(()=>{pair(146.8,6,.04,.08,1.5,.02);pair(220,7,.05,.05,1.4,.015);pair(293.7,4,.05,.15,1.6,.03)},800);
 const r=document.createElement('div');r.className='scan';document.body.appendChild(r);setTimeout(()=>r.remove(),1800)}
let entered=false;
function enter(){if(entered||!on)return;entered=true;try{sessionStorage.setItem('hud','1')}catch(e){}hud()}
let seen=false;try{seen=sessionStorage.getItem('hud')==='1'}catch(e){}
if(on&&!seen){
 ctx();
 setTimeout(()=>{if(ac&&ac.state==='running')enter();else['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,function f(){removeEventListener(ev,f);ctx();enter()},{once:true,passive:true}))},200)}
// Pause all audio while the tab is hidden
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden){clearTimeout(cT);ac.suspend()}else if(on||mOn){ac.resume();if(M)armChords()}});
// ---- Música de fundo ----
const mbtn=document.getElementById('mus'),cr=document.getElementById('credits');
let mOn=false,mGain=null,mTimer=null,mNodes=[],tracks=null,au=null,ti=0;
try{mOn=localStorage.getItem('mus')==='1'}catch(e){}
const CHORDS=[[110,164.8,220,329.6],[87.3,130.8,196,261.6],[98,146.8,220,293.7],[73.4,110,164.8,220]];
let M=null,cN=0,cT=null,starting=false;
function applyChord(){if(!M||!ac)return;const t=ac.currentTime,c=CHORDS[cN++%CHORDS.length];M.v.forEach((o,i)=>o.forEach(x=>x.frequency.setTargetAtTime(c[i],t,4)))}
function armChords(){clearTimeout(cT);cT=setTimeout(()=>{if(!M||document.hidden)return;applyChord();armChords()},24000)}
function genStart(){if(M||!ac)return;const t=ac.currentTime,out=ac.createGain();out.gain.value=0;out.gain.setTargetAtTime(.35,t,2);
 const send=ac.createGain();send.gain.value=1;out.connect(send);send.connect(bus);mGain=out;
 const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;lp.Q.value=.7;lp.connect(out);
 const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.03;lg.gain.value=140;lfo.connect(lg);lg.connect(lp.frequency);lfo.start(t);
 const nodes=[lfo,lg,lp,out,send],osc=[lfo],c=CHORDS[0],v=[];
 [[55,.05],[110,.03]].forEach(([f,g])=>{const o=ac.createOscillator(),gg=ac.createGain(),hp=ac.createBiquadFilter(),l2=ac.createBiquadFilter();o.type='sine';o.frequency.value=f;gg.gain.value=g;hp.type='highpass';hp.frequency.value=35;l2.type='lowpass';l2.frequency.value=140;o.connect(gg);gg.connect(hp);hp.connect(l2);l2.connect(out);o.start(t);osc.push(o);nodes.push(gg,hp,l2)});
 c.forEach((f,i)=>{const pair2=i<2?[0]:[-4,4],grp=[];pair2.forEach(dt=>{const o=ac.createOscillator(),g=ac.createGain(),p=ac.createStereoPanner();o.type=i<2?'sine':'triangle';o.frequency.value=f;o.detune.value=dt;g.gain.value=.06;p.pan.value=(i-1.5)*.25;o.connect(g);g.connect(p);p.connect(lp);o.start(t);osc.push(o);grp.push(o);nodes.push(g,p)});v.push(grp)});
 M={osc,nodes,v};cN=1;armChords();
 if(cr)cr.textContent=window.__t?window.__t('credits_gen'):''}
function genStop(){clearTimeout(cT);if(!M)return;const m=M,g=mGain;M=null;mGain=null;try{g.gain.cancelScheduledValues(ac.currentTime);g.gain.setTargetAtTime(0,ac.currentTime,.8)}catch(e){}
 setTimeout(()=>{m.osc.forEach(o=>{try{o.stop()}catch(e){}});m.nodes.forEach(n=>{try{n.disconnect()}catch(e){}})},3200)}
async function loadTracks(){if(tracks)return tracks;tracks=[];return tracks}
function fileStart(){const tr=tracks[ti%tracks.length];au=new Audio('assets/music/'+tr.file);au.volume=0;au.onended=()=>{ti++;if(mOn)fileStart()};
 au.play().catch(()=>{});let v=0;const iv=setInterval(()=>{v=Math.min(.5,v+.03);if(au)au.volume=v;if(v>=.5)clearInterval(iv)},100);
 if(cr)cr.textContent='Música: '+tr.title+' — '+tr.artist+' · '+tr.license+' · '+tr.source}
function fileStop(){if(!au)return;const a=au;au=null;a.onended=null;let v=a.volume;const iv=setInterval(()=>{v-=.05;if(v<=0){clearInterval(iv);a.pause()}else a.volume=v},60)}
async function musicStart(){if(starting||!ctx())return;starting=true;try{await loadTracks();if(!mOn)return;tracks.length?fileStart():genStart()}finally{starting=false}}
window.addEventListener('langchange',()=>{if(mGain&&cr)cr.textContent=window.__t('credits_gen')});
function musicStop(){genStop();fileStop();if(cr)cr.textContent=''}
function mui(){if(mbtn)mbtn.setAttribute('aria-pressed',mOn)}
mui();
mbtn&&mbtn.addEventListener('click',e=>{e.stopPropagation();mOn=!mOn;try{localStorage.setItem('mus',mOn?'1':'0')}catch(x){}mui();mOn?musicStart():musicStop()});
if(mOn)['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,function f(){removeEventListener(ev,f);if(mOn&&!mGain&&!au)musicStart()},{passive:true}));
})();
