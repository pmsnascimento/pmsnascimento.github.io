// Browser tests for the contact forms. Needs Playwright; skipped when it is not installed.
// Run: node tests/e2e.js
let chromium;try{({chromium}=require('playwright'))}catch(e){console.log('playwright not installed, skipped');process.exit(0)}
const path=require('path'),assert=require('assert');
const url=f=>'file://'+path.join(__dirname,'..',f);
let fails=0;
async function scenario(name,opts,fn){
 const b=await chromium.launch(),p=await b.newPage(),errs=[],calls=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/web3forms.com/client/**',r=>r.fulfill({body:opts.captchaLoads?'window.hcaptcha={}':''}));
 await p.route('**/dns.google/**',r=>opts.dns==='nx'?r.fulfill({json:{Status:3}}):opts.dns==='down'?r.abort():r.fulfill({json:{Status:0,Answer:[{}]}}));
 await p.route('**/api.web3forms.com/**',r=>{calls.push('w3');opts.w3==='fail'?r.fulfill({json:{success:false}}):opts.w3==='abort'?r.abort():opts.w3==='hang'?0:r.fulfill({json:{success:true}})});
 await p.route('**/formspree.io/**',r=>{calls.push('fs');opts.fs==='fail'?r.fulfill({status:500,body:'{}'}):r.fulfill({json:{ok:true}})});
 try{await fn(p,calls);console.log('ok   -',name)}catch(e){fails++;console.log('FAIL -',name,'\n    ',e.message.split('\n')[0])}
 if(errs.length){fails++;console.log('FAIL - page errors',errs)}
 await b.close()}
const fill=async(p,o={})=>{const f=p.locator('form').first();await f.locator('[name=name]').fill(o.name||'Ana Pêra');await f.locator('[name=email]').fill(o.email||'ana@gmail.com');await f.locator('[name=message]').fill(o.message||'Olá, gostava de saber mais sobre as apps.');return f};
const send=async(p,f,wait=4200)=>{await p.waitForTimeout(wait);await f.locator('button[type=submit]').click();await p.waitForTimeout(600)};
const msg=f=>f.locator('.fs').textContent();
(async()=>{
await scenario('person sends: Web3Forms only, no Formspree',{},async(p,c)=>{await p.goto(url('contacto.html'));const f=await fill(p);await send(p,f);assert.match(await msg(f),/enviada/);assert.deepStrictEqual(c,['w3'])});
await scenario('Web3Forms fails: falls back to Formspree',{w3:'fail'},async(p,c)=>{await p.goto(url('contacto.html'));const f=await fill(p);await send(p,f);assert.match(await msg(f),/enviada/);assert.deepStrictEqual(c,['w3','fs'])});
await scenario('Web3Forms unreachable: falls back to Formspree',{w3:'abort'},async(p,c)=>{await p.goto(url('contacto.html'));const f=await fill(p);await send(p,f);assert.match(await msg(f),/enviada/)});
await scenario('both fail: clear error, button usable again',{w3:'fail',fs:'fail'},async(p)=>{await p.goto(url('contacto.html'));const f=await fill(p);await send(p,f);assert.match(await msg(f),/Não foi possível/);assert.ok(await f.locator('button[type=submit]').isEnabled())});
await scenario('send is held before 4 seconds',{},async(p,c)=>{await p.goto(url('contacto.html'));const f=await fill(p);await send(p,f,300);assert.match(await msg(f),/momento/);assert.strictEqual(c.length,0)});
await scenario('DNS lookup down: person still sends',{dns:'down'},async(p)=>{await p.goto(url('contacto.html'));const f=await fill(p);await send(p,f);assert.match(await msg(f),/enviada/)});
await scenario('email domain that does not exist is refused',{dns:'nx'},async(p,c)=>{await p.goto(url('contacto.html'));const f=await fill(p,{email:'ana@dominio-inexistente-xyz.pt'});await send(p,f);assert.match(await msg(f),/não existe/);assert.strictEqual(c.length,0)});
await scenario('disposable email refused',{},async(p,c)=>{await p.goto(url('contacto.html'));const f=await fill(p,{email:'a@mailinator.com'});await send(p,f);assert.match(await msg(f),/permanente/);assert.strictEqual(c.length,0)});
await scenario('suspicious text, captcha cannot load: still sent',{},async(p,c)=>{await p.goto(url('contacto.html'));const f=await fill(p,{message:'Ver http://a.pt e http://b.pt por favor, obrigado.'});await send(p,f);assert.match(await msg(f),/enviada/)});
await scenario('suspicious text, captcha loaded: asked to confirm',{captchaLoads:true},async(p,c)=>{await p.goto(url('contacto.html'));const f=await fill(p,{message:'Ver http://a.pt e http://b.pt por favor, obrigado.'});await send(p,f);assert.match(await msg(f),/verificação/);assert.strictEqual(c.length,0);assert.notStrictEqual(await f.locator('.h-captcha').evaluate(e=>e.style.display),'none')});
await scenario('same message twice is refused',{},async(p,c)=>{await p.goto(url('contacto.html'));let f=await fill(p);await send(p,f);await p.reload();f=await fill(p);await send(p,f);assert.match(await msg(f),/já foi enviada/);assert.strictEqual(c.length,1)});
await scenario('server that never answers: gives up and falls back',{w3:'hang'},async(p,c)=>{await p.goto(url('contacto.html'));const f=await fill(p);await send(p,f);await p.waitForTimeout(10500);assert.match(await msg(f),/enviada/);assert.deepStrictEqual(c,['w3','fs'])});
await scenario('double click sends only once',{},async(p,c)=>{await p.goto(url('contacto.html'));const f=await fill(p);await p.waitForTimeout(4200);const b=f.locator('button[type=submit]');await b.dblclick();await p.waitForTimeout(800);assert.strictEqual(c.filter(x=>x==='w3').length,1)});
await scenario('tester form: needs the tick, then shows the steps',{},async(p,c)=>{await p.goto(url('apps/almighty-24.html'));const f=p.locator('form[data-kind=tester]');await f.locator('[name=email]').fill('pai@gmail.com');await p.waitForTimeout(4200);assert.ok(await p.locator('#tsteps').isHidden());await f.locator('[name=adult]').check();await f.locator('button[type=submit]').click();await p.waitForTimeout(600);assert.match(await f.locator('.fs').textContent(),/Pedido enviado/);assert.ok(await p.locator('#tsteps').isVisible())});
await scenario('English: messages switch language',{},async(p)=>{await p.goto(url('contacto.html'));await p.click('#lang');const f=await fill(p,{message:'Hello, I would like to know more about the apps.'});await send(p,f);assert.match(await msg(f),/Message sent/)});
console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
