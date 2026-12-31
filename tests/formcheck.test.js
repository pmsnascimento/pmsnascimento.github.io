const test=require('node:test'),assert=require('node:assert');
const F=require('../assets/formcheck.js');
const ok=(o={})=>Object.assign({name:'Ana Sofia Pêra',email:'ana.pera@gmail.com',message:'Olá! Gostava de saber mais sobre a app dos painéis, obrigada.'},o);
const env=(o={})=>Object.assign({human:true,elapsedMs:30000,recent:0,lastHashes:[],captchaAvailable:true,kind:'contact'},o);
const act=(d,e)=>F.evaluate(d,e).action;

// ---- real people are never blocked
test('normal message is allowed',()=>assert.equal(act(ok(),env()),'allow'));
test('slow typist (10 minutes) is allowed',()=>assert.equal(act(ok(),env({elapsedMs:600000})),'allow'));
test('autofill: filled fast but after 4s and after an interaction',()=>assert.equal(act(ok(),env({elapsedMs:4500})),'allow'));
test('mobile keyboard: autocapitalised, emoji, curly quotes',()=>assert.equal(act(ok({message:'Olá 👋 Gostava de falar sobre o “Almighty 24”, pode ser?'}),env()),'allow'));
test('long message under limit',()=>assert.equal(act(ok({message:'a b c '.repeat(600)}),env()),'allow'));
test('accents and cedilla in name and text',()=>assert.equal(act(ok({name:'João Conceição',message:'Preciso de ajuda com a instalação, não consigo ligar à rede.'}),env()),'allow'));
test('one link is fine',()=>assert.equal(act(ok({message:'Ver o erro aqui https://example.org/captura.png por favor.'}),env()),'allow'));
test('plus-address and subdomain emails',()=>{assert.equal(act(ok({email:'ana+site@mail.empresa.pt'}),env()),'allow')});
test('English message',()=>assert.equal(act(ok({message:'Hello, I would like to ask about the Garmin app.'}),env()),'allow'));
test('captcha fails to load: never blocks, sends anyway',()=>assert.equal(act(ok({message:'see http://a.com and http://b.com please'}),env({captchaAvailable:false})),'allow'));
test('no interaction detected: shows captcha, never blocks',()=>assert.equal(act(ok(),env({human:false})),'captcha'));
test('word "crypto" in a normal sentence shows captcha, not a block',()=>assert.equal(act(ok({message:'Gostava de uma app para ver os preços da crypto.'}),env()),'captcha'));
test('substring is not a spam word (seoul, casino in names)',()=>assert.equal(act(ok({message:'Estive em Seoul e vi a app a funcionar muito bem.'}),env()),'allow'));
test('rate limit leaves room for 4 sends',()=>assert.equal(act(ok(),env({recent:4})),'allow'));

// ---- bad input
test('invalid email format blocked',()=>{for(const e of['ana','ana@','@x.pt','ana@x','a b@x.pt'])assert.equal(F.evaluate(ok({email:e}),env()).reason,'f_bad_email',e)});
test('disposable emails blocked, incl. subdomain',()=>{for(const e of['a@mailinator.com','a@x.yopmail.com','a@GUERRILLAMAIL.com'])assert.equal(F.evaluate(ok({email:e}),env()).reason,'f_disposable',e)});
test('html in message blocked',()=>assert.equal(F.evaluate(ok({message:'Olá <script>alert(1)</script> teste'}),env()).reason,'f_html'));
test('less-than sign in normal text is not html',()=>assert.equal(act(ok({message:'Funciona se a temperatura for < 5 graus ou > 40 graus?'}),env()),'allow'));
test('too short and too long',()=>{assert.equal(F.evaluate(ok({message:'oi'}),env()).reason,'f_short');assert.equal(F.evaluate(ok({message:'x '.repeat(2100)}),env()).reason,'f_long')});
test('duplicate message blocked, ignoring case, accents and spaces',()=>{const m='Gostava de saber mais sobre a app.';assert.equal(F.evaluate(ok({message:'  GOSTAVA de  sabér mais sobre a app. '}),env({lastHashes:[F.hash(m)]})).reason,'f_dup')});
test('too fast is held, rate limit holds',()=>{assert.equal(F.evaluate(ok(),env({elapsedMs:1000})).reason,'f_wait');assert.equal(F.evaluate(ok(),env({recent:5})).reason,'f_limit')});
test('honeypots drop silently',()=>{assert.equal(act(ok({botcheck:'on'}),env()),'silent');assert.equal(act(ok({_gotcha:'x'}),env()),'silent')});

// ---- suspicious: captcha
test('several links, spam words, foreign-only, gibberish, webdriver, headless',()=>{
 assert.equal(act(ok({message:'http://a.com http://b.com http://c.com'}),env()),'captcha');
 assert.equal(act(ok({message:'Best casino bonus, free spins now'}),env()),'captcha');
 assert.equal(act(ok({message:'这是一个很长的测试消息关于推广服务'}),env()),'captcha');
 assert.equal(act(ok({message:'qwrtpsdfghjklzxcvbnm asdf'}),env()),'captcha');
 assert.equal(act(ok(),env({webdriver:true})),'captcha');
 assert.equal(act(ok(),env({ua:'Mozilla HeadlessChrome/120'})),'captcha')});

// ---- Almighty 24 tester form
test('tester: email and adult tick required, no message needed',()=>{
 const t=env({kind:'tester'});
 assert.equal(act({name:'',email:'pai@gmail.com',adult:'on'},t),'allow');
 assert.equal(F.evaluate({email:'pai@gmail.com'},t).reason,'f_adult');
 assert.equal(F.evaluate({email:'x',adult:'on'},t).reason,'f_bad_email');
 assert.equal(F.evaluate({email:'a@mailinator.com',adult:'on'},t).reason,'f_disposable')});

// ---- DNS check never blocks a person because of a network problem
test('domain check: nx blocks only on explicit NXDOMAIN',async()=>{
 const f=(j)=>()=>Promise.resolve({json:()=>Promise.resolve(j)});
 assert.equal(await F.domainCheck('x.pt',f({Status:3})),'nx');
 assert.equal(await F.domainCheck('x.pt',f({Status:0,Answer:[{}]})),'ok');
 assert.equal(await F.domainCheck('x.pt',f({Status:0})),'ok');
 assert.equal(await F.domainCheck('x.pt',()=>Promise.reject(new Error('net'))),'unknown');
 assert.equal(await F.domainCheck('x.pt',()=>new Promise(()=>{}),50),'unknown');
 assert.equal(await F.domainCheck('x.pt',f({Status:2})),'unknown')});

// ---- regression: false positives that would block a real person
test('math and comparisons are not html',()=>{for(const m of['Funciona se a<b e c>d, certo?','Gosto de <3 muito, a app é boa','Preço < 5€ e > 2€ é possível?','Use a seta -> para continuar, obrigado'])assert.equal(act(ok({message:m}),env()),'allow',m)});
test('real html is still caught',()=>{for(const m of['<script>x</script> teste teste','<img src=x onerror=alert(1)> olá olá','<a href="http://x.pt">clica aqui</a> ok','olá <!-- comentário --> olá olá','javascript:alert(1) olá olá'])assert.equal(F.evaluate(ok({message:m}),env()).reason,'f_html',m)});
test('long words in other languages do not look like gibberish',()=>{for(const m of['Rechtsschutzversicherungsgesellschaften funcionam bem?','Chrząszcz brzmi w trzcinie, não percebo.','Strengths and Angstschweiß são palavras difíceis.'])assert.equal(act(ok({message:m}),env()),'allow',m)});
test('names with apostrophes, hyphens and non-latin scripts do not block',()=>{for(const n of["D'Ávila","Maria-João","José Álvaro Conceição","O'Neil"])assert.equal(act(ok({name:n}),env()),'allow',n)});
test('short non-latin name is not flagged',()=>assert.equal(act(ok({name:'李雷'}),env()),'allow'));
test('email with surrounding spaces is accepted',()=>assert.equal(F.checkEmail('  ana@gmail.com ').ok,true));
test('very long email rejected, long local part ok',()=>{assert.equal(F.checkEmail('a'.repeat(260)+'@x.pt').ok,false);assert.equal(F.checkEmail('a'.repeat(60)+'@x.pt').ok,true)});
test('unicode normalisation: spam word with accents or caps is still seen',()=>{assert.equal(F.spamWord('CÁSINO grátis'),'casino');assert.equal(F.spamWord('Casino grátis'),'casino')});
test('hash is stable and ignores case, spaces and accents',()=>assert.equal(F.hash('Olá  Mundo'),F.hash(' ola mundo ')));
test('empty and missing fields never throw',()=>{assert.doesNotThrow(()=>F.evaluate({},{}));assert.doesNotThrow(()=>F.evaluate(undefined,undefined));assert.equal(F.evaluate({},{}).action,'block')});
test('every action is one of the known values',()=>{const a=['allow','captcha','block','silent'];for(const m of['','x','casino casino casino','ok ok ok ok ok ok ok ok ok'])assert.ok(a.includes(F.evaluate(ok({message:m}),env()).action))});
test('rate limit boundary: 4 recent allowed, 5 blocked',()=>{assert.equal(act(ok(),env({recent:4})),'allow');assert.equal(act(ok(),env({recent:5})),'block')});
test('fill time boundary: 4s is allowed, 3.9s held',()=>{assert.equal(act(ok(),env({elapsedMs:4000})),'allow');assert.equal(act(ok(),env({elapsedMs:3999})),'block')});
