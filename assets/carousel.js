/* Shared screenshot frame: one frame, rotates by itself, follows user input, resumes when idle, click opens a larger view.
   Markup: <div class="car" data-car><figure class="cs"><img class="l pt" src=""><img class="l en" src=""><figcaption>…</figcaption></figure>…</div> */
(function () {
  var css = '.car{position:relative;border:1px solid var(--line);background:var(--card);padding:.8rem .8rem 2.6rem;max-width:980px;margin:0 auto;outline:none}' +
    '.car .vp{position:relative;aspect-ratio:16/10;max-height:72vh;width:100%;overflow:hidden;cursor:zoom-in;background:rgba(0,0,0,.25)}' +
    '.car .cs{position:absolute;inset:0;margin:0;opacity:0;transition:opacity .6s ease;display:flex;align-items:center;justify-content:center;pointer-events:none}' +
    '.car .cs.on{opacity:1;pointer-events:auto}' +
    '.car .cs img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;display:block}' +
    '.car .cs figcaption{display:none}' +
    'html[lang=en] .car img.l.pt,html:not([lang=en]) .car img.l.en{display:none}' +
    '.car .cap{position:absolute;left:.8rem;right:8rem;bottom:.7rem;font:.72rem var(--mono);color:var(--mut);letter-spacing:.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.car .dots{position:absolute;right:.8rem;bottom:.55rem;display:flex;gap:.35rem}' +
    '.car .dots button{width:.65rem;height:.65rem;border-radius:50%;border:1px solid var(--a);background:transparent;padding:0;cursor:pointer}' +
    '.car .dots button.on{background:var(--a)}' +
    '.car .nav{position:absolute;top:45%;width:2.4rem;height:2.4rem;border:1px solid var(--line);background:rgba(8,12,20,.7);color:var(--fg);font:1.1rem var(--mono);cursor:pointer;opacity:0;transition:opacity .2s}' +
    '.car:hover .nav,.car:focus-within .nav{opacity:1}.car .prev{left:1rem}.car .next{right:1rem}' +
    '@media(hover:none){.car .nav{opacity:.8}}' +
    '.car .bar{position:absolute;left:.8rem;right:.8rem;bottom:2.3rem;height:2px;background:transparent}.car .bar i{display:block;height:100%;width:0;background:var(--a);opacity:.6}' +
    '.lb{position:fixed;inset:0;z-index:1000;background:rgba(3,6,12,.92);display:flex;align-items:center;justify-content:center;flex-direction:column;padding:2.5rem 1rem 1rem}' +
    '.lb img{max-width:96vw;max-height:84vh;object-fit:contain;border:1px solid var(--line)}' +
    '.lb .t{color:var(--mut);font:.78rem var(--mono);margin-top:.8rem;letter-spacing:.06em;text-align:center}' +
    '.lb button{position:absolute;background:rgba(8,12,20,.8);border:1px solid var(--line);color:var(--fg);font:1.2rem var(--mono);width:2.6rem;height:2.6rem;cursor:pointer}' +
    '.lb .x{top:.8rem;right:.8rem}.lb .p{left:.8rem;top:50%}.lb .n{right:.8rem;top:50%}' +
    '@media(prefers-reduced-motion:reduce){.car .cs{transition:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var IDLE = 7000, EVERY = 5000;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lang() { return document.documentElement.lang === 'en' ? 'en' : 'pt'; }

  document.querySelectorAll('[data-car]').forEach(function (car) {
    var slides = [].slice.call(car.querySelectorAll('.cs')), n = slides.length, i = 0, timer = null, idle = null, modal = null, bar;
    if (!n) return;
    car.tabIndex = 0; car.setAttribute('role', 'region');
    var vp = document.createElement('div'); vp.className = 'vp';
    slides.forEach(function (s) { vp.appendChild(s); });
    car.insertBefore(vp, car.firstChild);
    var cap = document.createElement('div'); cap.className = 'cap'; car.appendChild(cap);
    bar = document.createElement('div'); bar.className = 'bar'; bar.innerHTML = '<i></i>'; car.appendChild(bar);
    var dots = document.createElement('div'); dots.className = 'dots'; car.appendChild(dots);
    var db = slides.map(function (s, k) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', (k + 1) + '/' + n); b.onclick = function () { go(k, true); }; dots.appendChild(b); return b; });
    if (n > 1) ['prev', 'next'].forEach(function (c) { var b = document.createElement('button'); b.type = 'button'; b.className = 'nav ' + c; b.textContent = c === 'prev' ? '‹' : '›'; b.setAttribute('aria-label', c); b.onclick = function (e) { e.stopPropagation(); go(i + (c === 'prev' ? -1 : 1), true); }; car.appendChild(b); });
    function caption(k) { var f = slides[k].querySelector('figcaption'); var sp = f && f.querySelector('.l.' + lang()); return sp ? sp.textContent : (f ? f.textContent : ''); }
    function show() { slides.forEach(function (s, k) { s.classList.toggle('on', k === i); db[k].classList.toggle('on', k === i); }); cap.textContent = caption(i); }
    function progress(on) { var el = bar.firstChild; el.style.transition = 'none'; el.style.width = '0'; if (on) { void el.offsetWidth; el.style.transition = 'width ' + EVERY + 'ms linear'; el.style.width = '100%'; } }
    function play() { stop(); if (reduce || n < 2 || document.hidden) return; progress(true); timer = setTimeout(function () { go(i + 1, false); }, EVERY); }
    function stop() { clearTimeout(timer); clearTimeout(idle); progress(false); }
    function go(k, user) { i = (k + n) % n; show(); if (modal) lbShow(); if (user) { stop(); idle = setTimeout(play, IDLE); } else play(); }
    function visible() { var r = car.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
    car.addEventListener('mouseenter', function () { if (!modal) stop(); });
    car.addEventListener('mouseleave', function () { if (!modal) { stop(); idle = setTimeout(play, 1500); } });
    car.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { go(i - 1, true); e.preventDefault(); } else if (e.key === 'ArrowRight') { go(i + 1, true); e.preventDefault(); } else if (e.key === 'Enter' && e.target === car) openLb(); });
    var x0 = null;
    vp.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; stop(); }, { passive: true });
    vp.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1), true); else { idle = setTimeout(play, IDLE); } }, { passive: true });
    vp.addEventListener('click', openLb);
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : play(); });
    new MutationObserver(function () { cap.textContent = caption(i); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    function lbShow() { var im = slides[i].querySelector('img.l.' + lang()) || slides[i].querySelector('img'); modal.img.src = im.currentSrc || im.src; modal.img.alt = caption(i); modal.t.textContent = caption(i) + '  ·  ' + (i + 1) + '/' + n; }
    function openLb() {
      if (modal) return; stop();
      var d = document.createElement('div'); d.className = 'lb'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
      d.innerHTML = '<img alt=""><div class="t"></div><button class="x" aria-label="close">×</button>' + (n > 1 ? '<button class="p" aria-label="prev">‹</button><button class="n" aria-label="next">›</button>' : '');
      modal = { el: d, img: d.querySelector('img'), t: d.querySelector('.t') };
      d.addEventListener('click', function (e) { if (e.target === d || e.target.classList.contains('x')) closeLb(); });
      var p = d.querySelector('.p'), nx = d.querySelector('.n');
      if (p) { p.onclick = function (e) { e.stopPropagation(); go(i - 1, true); }; nx.onclick = function (e) { e.stopPropagation(); go(i + 1, true); }; }
      modal.key = function (e) { if (e.key === 'Escape') closeLb(); else if (e.key === 'ArrowLeft') go(i - 1, true); else if (e.key === 'ArrowRight') go(i + 1, true); };
      document.addEventListener('keydown', modal.key); document.body.appendChild(d); document.body.style.overflow = 'hidden'; lbShow(); d.querySelector('.x').focus();
    }
    function closeLb() { if (!modal) return; document.removeEventListener('keydown', modal.key); modal.el.remove(); modal = null; document.body.style.overflow = ''; car.focus({ preventScroll: true }); idle = setTimeout(play, IDLE); }
    show();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { if (!timer && !idle) play(); } else if (!modal) { stop(); } }); }, { threshold: .3 }).observe(car); else play();
  });
})();
