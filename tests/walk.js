// Visitor walk-through in a real browser: home, every project card, language switch, menu, back. Needs Playwright.
let chromium;try{({chromium}=require('playwright'))}catch(e){console.log('playwright not installed, skipped');process.exit(0)}
const path=require('path'),assert=require('assert');
const url=f=>'file://'+path.join(__dirname,'..',f);
(async()=>{const b=await chromium.launch();let fails=0;
for(const [name,vp] of [['desktop',{width:1280,height:800}],['phone',{width:390,height:844}]]){
 const p=await b.newPage({viewport:vp}),errs=[],bad=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400)bad.push(r.url())});p.on('requestfailed',r=>{if(!/web3forms|dns.google|formspree/.test(r.url()))bad.push('FAILED '+r.url())});
 await p.goto(url('index.html'));await p.waitForTimeout(800);
 const hrefs=await p.evaluate(()=>{document.querySelector('.blk[data-b="apps"]').click();return[...new Set([...document.querySelectorAll('.blk')].map(b=>b.dataset.b))]});
 const slugs=await p.evaluate(()=>{const s=new Set();document.querySelectorAll('.blk').forEach(b=>{b.click();document.querySelectorAll('#pgrid a.card').forEach(a=>s.add(a.getAttribute('href')))});return[...s]});
 try{assert.ok(slugs.length>=10,'cards found: '+slugs.length)
  for(const h of slugs){await p.goto(url(h));await p.waitForTimeout(400);
   assert.ok(await p.locator('canvas#fx').count()===1,h+' background');assert.ok(await p.locator('nav a').count()>=6,h+' menu');assert.ok(await p.locator('#lang').count()===1,h+' language button');assert.ok(await p.locator('#snd').count()===1&&await p.locator('#mus').count()===1,h+' sound buttons');
   const broken=await p.evaluate(()=>[...document.images].filter(i=>i.offsetParent!==null&&(!i.complete||i.naturalWidth===0)).map(i=>i.src));assert.deepStrictEqual(broken,[],h+' images');
   const before=await p.locator('h1').first().innerText();await p.click('#lang');await p.waitForTimeout(250);const after=await p.locator('h1').first().innerText();assert.ok(await p.evaluate(()=>document.documentElement.lang)==='en','html lang '+h);await p.click('#lang');
   await p.click('nav a[href$="index.html#projetos"]');await p.waitForTimeout(400);assert.ok(p.url().endsWith('index.html#projetos'),'menu to projects from '+h)}
  assert.deepStrictEqual(errs,[],'page errors');assert.deepStrictEqual(bad,[],'bad responses');
  console.log('ok   -',name,slugs.length,'project pages')}catch(e){fails++;console.log('FAIL -',name,e.message.split('\n')[0],bad.slice(0,3))}
 await p.close()}
await b.close();process.exit(fails?1:0)})();
