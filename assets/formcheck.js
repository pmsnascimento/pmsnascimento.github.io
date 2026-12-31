(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FormCheck=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
var LIMITS={minMsg:10,maxMsg:4000,minWaitMs:4000,perHour:5,maxLinks:1};
var DISPOSABLE=['mailinator.com','guerrillamail.com','guerrillamail.net','10minutemail.com','10minutemail.net','tempmail.com','temp-mail.org','temp-mail.io','yopmail.com','yopmail.fr','trashmail.com','throwawaymail.com','getnada.com','sharklasers.com','maildrop.cc','dispostable.com','fakeinbox.com','mintemail.com','mohmal.com','emailondeck.com','tempinbox.com','spamgourmet.com','mailnesia.com','moakt.com','tmpmail.org','burnermail.io','discard.email','mail.tm','inboxkitten.com','tempail.com'];
var SPAM=['casino','casinos','crypto','cryptocurrency','bitcoin','forex','seo','backlink','backlinks','viagra','cialis','porn','xxx','loan','loans','jackpot','betting','escort','replica','lottery','payday','weight loss','sex','pills','investment opportunity','double your','click here','guaranteed income'];
function norm(s){s=String(s==null?'':s);try{s=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'')}catch(e){}return s.toLowerCase()}
function emailParts(e){e=String(e||'').trim();if(e.length>254)return null;var m=/^([^\s@]+)@([^\s@]+\.[^\s@.]{2,})$/.exec(e);return m?{user:m[1],domain:m[2].toLowerCase()}:null}
function checkEmail(e){var p=emailParts(e);if(!p)return{ok:false,reason:'f_bad_email'};
 var d=p.domain;for(var i=0;i<DISPOSABLE.length;i++){if(d===DISPOSABLE[i]||d.slice(-DISPOSABLE[i].length-1)==='.'+DISPOSABLE[i])return{ok:false,reason:'f_disposable'}}
 return{ok:true,domain:d}}
var TAGS='script|style|iframe|frame|img|svg|a|b|i|u|p|br|hr|div|span|link|meta|object|embed|form|input|button|textarea|select|body|html|head|title|table|tr|td|th|ul|ol|li|h[1-6]|video|audio|source|details|base|marquee|font|center';
var HTML_RE=new RegExp('<\\s*/?\\s*(?:'+TAGS+')(?:\\s+[^<>]*=[^<>]*|\\s*/?)>|<!--|<\\?|<!\\[CDATA\\[|javascript:','i');
function hasHtml(t){return HTML_RE.test(String(t||''))}
function countLinks(t){return(String(t||'').match(/(https?:\/\/|www\.)\S+/gi)||[]).length}
function spamWord(t){var n=' '+norm(t).replace(/[^a-z0-9]+/g,' ')+' ';for(var i=0;i<SPAM.length;i++){if(n.indexOf(' '+SPAM[i]+' ')>-1)return SPAM[i]}return null}
function foreignOnly(t){var letters=String(t||'').replace(/[^\p{L}]/gu,'');if(letters.length<8)return false;var lat=(letters.match(/\p{Script=Latin}/gu)||[]).length;return lat/letters.length<.5}
function gibberish(t){t=String(t||'');return /[bcdfghjklmnpqrstvwxyz]{9,}/i.test(t.replace(/https?:\/\/\S+/gi,''))||/(.)\1{9,}/.test(t)}
function hash(t){var s=norm(t).replace(/\s+/g,' ').trim(),h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return String(h)}
function suspicion(d,env){var r=[],t=(d.message||'')+' '+(d.name||'');
 if(countLinks(t)>LIMITS.maxLinks)r.push('links');
 if(spamWord(t))r.push('spamword');
 if(foreignOnly(t))r.push('script');
 if(gibberish(t))r.push('gibberish');
 if(env&&env.webdriver)r.push('webdriver');
 if(env&&env.ua&&/headless|phantomjs|selenium|puppeteer/i.test(env.ua))r.push('headless');
 return r}
// action: allow | captcha | block | silent
function evaluate(d,env){env=env||{};d=d||{};var tester=env.kind==='tester';
 if(d.botcheck||d._gotcha)return{action:'silent'};
 var e=checkEmail(d.email);if(!e.ok)return{action:'block',reason:e.reason};
 if(tester){if(!d.adult)return{action:'block',reason:'f_adult'}}
 else{var m=String(d.message||'').trim();
  if(hasHtml(m)||hasHtml(d.name))return{action:'block',reason:'f_html'};
  if(m.length<LIMITS.minMsg)return{action:'block',reason:'f_short'};
  if(m.length>LIMITS.maxMsg)return{action:'block',reason:'f_long'};
  if(env.lastHashes&&env.lastHashes.indexOf(hash(m))>-1)return{action:'block',reason:'f_dup'}}
 if(env.elapsedMs!=null&&env.elapsedMs<LIMITS.minWaitMs)return{action:'block',reason:'f_wait'};
 if((env.recent||0)>=LIMITS.perHour)return{action:'block',reason:'f_limit'};
 var s=suspicion(d,env);if(!env.human)s.push('nointeraction');
 if(s.length)return{action:env.captchaAvailable===false?'allow':'captcha',reasons:s};
 return{action:'allow'}}
function domainCheck(domain,fetchFn,timeoutMs){
 return new Promise(function(res){var done=false;function fin(v){if(!done){done=true;res(v)}}
  setTimeout(function(){fin('unknown')},timeoutMs||2500);
  try{fetchFn('https://dns.google/resolve?name='+encodeURIComponent(domain)+'&type=MX').then(function(r){return r.json()}).then(function(j){
   if(j&&j.Status===3)return fin('nx');
   if(j&&j.Status===0)return fin('ok');
   fin('unknown')}).catch(function(){fin('unknown')})}catch(x){fin('unknown')}})}
return{LIMITS:LIMITS,checkEmail:checkEmail,hasHtml:hasHtml,countLinks:countLinks,spamWord:spamWord,foreignOnly:foreignOnly,gibberish:gibberish,hash:hash,suspicion:suspicion,evaluate:evaluate,domainCheck:domainCheck}});
