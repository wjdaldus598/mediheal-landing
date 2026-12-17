/* ------------------------------------------------------------------
  MEDIHEAL Brand Landing (Portfolio) — editorial edition
  GSAP 3.11 + ScrollTrigger / Lenis 1.1 / vanilla JS
------------------------------------------------------------------ */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var rem = function (v) { return v * parseFloat(getComputedStyle(root).fontSize); };
  var cssVar = function (n) { return getComputedStyle(root).getPropertyValue(n).trim(); };
  var clamp = gsap.utils.clamp;

  gsap.registerPlugin(ScrollTrigger);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ---------- split helpers ---------- */
  function splitChars(el) {
    var txt = el.textContent;
    el.textContent = '';
    txt.split('').forEach(function (ch) {
      var s = document.createElement('span');
      s.className = 'char';
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      el.appendChild(s);
    });
  }

  function splitWords(el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement('span');
          w.className = 'word';
          w.textContent = part;
          frag.appendChild(w);
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1 && !node.classList.contains('chip')) {
        splitWords(node);
      }
    });
  }

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  function scrollToTarget(t) {
    if (lenis) lenis.scrollTo(t, { duration: 1.6, easing: function (x) { return 1 - Math.pow(1 - x, 4); } });
    else if (t === 0) window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ---------- clock ---------- */
  function initClock() {
    var els = $$('.clock-time');
    var fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    var tick = function () { var v = fmt.format(new Date()); els.forEach(function (e) { e.textContent = v; }); };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- header / menu ---------- */
  function initHeader() {
    var btn = $('.btn-menu');
    var panel = $('#menuPanel');
    function setMenu(open) {
      body.classList.toggle('menu-open', open);
      panel.classList.toggle('is-open', open);
      panel.setAttribute('aria-hidden', String(!open));
      btn.setAttribute('aria-expanded', String(open));
      btn.firstElementChild.textContent = open ? 'Close' : 'Menu';
      if (lenis) open ? lenis.stop() : lenis.start();
    }
    btn.addEventListener('click', function () { setMenu(!panel.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) setMenu(false); });

    $$('[data-scroll]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        var t = $(id);
        if (!t) return;
        e.preventDefault();
        if (panel.classList.contains('is-open')) setMenu(false);
        scrollToTarget(id === '#top' ? 0 : t);
      });
    });

    ['philosophy', 'lab', 'index', 'ritual'].forEach(function (id) {
      var link = $('.gnb a[href="#' + id + '"]');
      ScrollTrigger.create({
        trigger: '#' + id, start: 'top center', end: 'bottom center',
        onToggle: function (self) { link.classList.toggle('is-active', self.isActive); }
      });
    });
  }

  /* ---------- cursor ---------- */
  function initCursor() {
    if (!fine) return;
    root.classList.add('has-cursor');
    var c = $('.cursor');
    var label = $('.cursor-label');
    var xTo = gsap.quickTo(c, 'x', { duration: 0.2, ease: 'power3' });
    var yTo = gsap.quickTo(c, 'y', { duration: 0.2, ease: 'power3' });
    window.addEventListener('pointermove', function (e) { xTo(e.clientX); yTo(e.clientY); c.classList.remove('is-hidden'); });
    root.addEventListener('mouseleave', function () { c.classList.add('is-hidden'); });
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest('[data-cursor], a, button');
      var txt = t && t.getAttribute('data-cursor');
      c.classList.toggle('is-label', !!txt);
      c.classList.toggle('is-hover', !!t && !txt);
      if (txt) label.textContent = txt;
    });
  }

  function initMagnetic() {
    if (!fine || reduce) return;
    $$('.magnetic').forEach(function (el) {
      var xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      var yTo = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.4);
        yTo((e.clientY - r.top - r.height / 2) * 0.4);
      });
      el.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
    });
  }

  /* ---------- hero image trail ---------- */
  function initTrail() {
    if (!fine || reduce) return;
    var stage = $('.hero-stage');
    var wrap = $('.trail');
    var srcs = $$('.row-thumb').map(function (i) { return i.getAttribute('src'); });
    var pool = [];
    for (var i = 0; i < 12; i++) {
      var d = document.createElement('div');
      d.className = 'trail-item';
      d.innerHTML = '<img alt="" src="' + srcs[i % srcs.length] + '">';
      wrap.appendChild(d);
      gsap.set(d, { xPercent: -50, yPercent: -50, opacity: 0 });
      pool.push(d);
    }
    var n = 0, z = 1, last = null;
    stage.addEventListener('pointermove', function (e) {
      if (body.classList.contains('is-loading') || window.scrollY > window.innerHeight * 0.3) return;
      var r = stage.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      if (last && Math.hypot(x - last.x, y - last.y) < rem(120)) return;
      var dx = last ? x - last.x : 0;
      last = { x: x, y: y };
      var el = pool[n % pool.length];
      el.querySelector('img').src = srcs[n % srcs.length];
      n++;
      el.style.zIndex = z++;
      gsap.killTweensOf(el);
      gsap.timeline()
        .fromTo(el, { x: x - dx * 0.4, y: y, scale: 0.5, opacity: 1, rotation: gsap.utils.random(-10, 10) },
          { x: x, scale: 1, duration: 0.5, ease: 'expo.out' })
        .to(el, { y: '+=' + rem(120), scale: 0.3, opacity: 0, duration: 0.9, ease: 'power3.in' }, 0.45);
    });
  }

  /* ---------- intro ---------- */
  function playIntro() {
    if (reduce) {
      $('.loader').style.display = 'none';
      body.classList.remove('is-loading');
      return;
    }
    var imgs = $$('.loader-frame img');
    var num = $('.loader-count .num');
    var c = { v: 0 };
    var tl = gsap.timeline();
    tl.to(c, { v: 100, duration: 2.2, ease: 'power2.inOut', onUpdate: function () { num.textContent = Math.round(c.v); } }, 0);
    imgs.forEach(function (img, i) {
      tl.set(imgs, { opacity: 0 }, i * 0.34).set(img, { opacity: 1 }, i * 0.34);
    });
    tl.fromTo('.loader-frame', { scale: 0.86 }, { scale: 1, duration: 2.2, ease: 'power2.inOut' }, 0)
      .to('.loader-meta, .loader-count', { opacity: 0, y: -20, duration: 0.5, ease: 'power2.in' }, 2.3)
      .to('.loader-bg', { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, 2.4)
      .fromTo('.hero-word .char', { yPercent: 110 }, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.05, immediateRender: true }, 3.05)
      .fromTo('.hero-meta', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.08, immediateRender: true }, 3.2)
      .add(function () {
        $('.loader').style.display = 'none';
        body.classList.remove('is-loading');
        if (lenis) lenis.start();
      }, 3.5);
  }

  /* ---------- scroll motion ---------- */
  function initMotion() {
    var mm = gsap.matchMedia();

    mm.add({
      desk: '(min-width: 1025px)',
      mo: '(max-width: 1024px)',
      motion: '(prefers-reduced-motion: no-preference)'
    }, function (ctx) {
      var desk = ctx.conditions.desk;
      if (!ctx.conditions.motion) return;

      /* hero : words split apart, frame opens to full screen */
      var fy = cssVar('--fy'), fx = cssVar('--fx');
      gsap.timeline({
        scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=170%', pin: true, scrub: 1 }
      })
        .to('.hero-word--l', { xPercent: -130, ease: 'power1.in', duration: 1 }, 0)
        .to('.hero-word--r', { xPercent: 130, ease: 'power1.in', duration: 1 }, 0)
        .to('.hero-meta', { opacity: 0, duration: 0.25 }, 0)
        .fromTo('.hero-frame', { clipPath: 'inset(' + fy + ' ' + fx + ' ' + fy + ' ' + fx + ')' },
          { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', duration: 1 }, 0)
        .fromTo('.hero-frame-img img', { scale: 1.25 }, { scale: 1, ease: 'power2.inOut', duration: 1 }, 0)
        .to('.hero-over', { opacity: 1, duration: 0.25 }, 0.75)
        .fromTo('.hero-over .ln > span', { yPercent: 115 }, { yPercent: 0, stagger: 0.12, duration: 0.45, ease: 'power3.out' }, 0.8)
        .to({}, { duration: 0.35 });

      /* line reveals */
      $$('.ln > span').forEach(function (s) {
        if (s.closest('.hero') || s.closest('.lab-intro')) return;
        gsap.fromTo(s, { yPercent: 115 }, {
          yPercent: 0, duration: 1.2, ease: 'expo.out',
          scrollTrigger: { trigger: s.parentNode, start: 'top 88%' }
        });
      });

      /* philosophy : word highlight + pill images open */
      gsap.fromTo('.philo-txt .word', { opacity: 0.12 }, {
        opacity: 1, stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: '.philo-txt', start: 'top 80%', end: 'bottom 50%', scrub: true }
      });
      $$('.chip').forEach(function (chip) {
        gsap.timeline({ scrollTrigger: { trigger: chip, start: 'top 85%', end: 'top 55%', scrub: true } })
          .fromTo(chip, { width: 0 }, { width: '1.7em', ease: 'none' }, 0)
          .fromTo(chip.querySelector('img'), { scale: 1.6 }, { scale: 1, ease: 'none' }, 0);
      });
      $$('.stats strong').forEach(function (el, i) {
        var to = +el.dataset.count, suf = el.dataset.suffix || '', o = { v: to > 1000 ? 1950 : 0 };
        gsap.to(o, {
          v: to, duration: 2, delay: i * 0.1, ease: 'power3.out',
          onUpdate: function () { el.textContent = Math.round(o.v) + suf; },
          scrollTrigger: { trigger: '.stats', start: 'top 85%' }
        });
      });
      gsap.fromTo('.stats li', { y: 40, opacity: 0 }, {
        y: 0, opacity: 1, stagger: 0.08, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: '.stats', start: 'top 85%' }
      });

      /* lab */
      var lab = $('.lab');
      if (desk) {
        lab.classList.add('is-h');
        var track = $('.lab-track');
        var bar = $('.lab-progress i');
        var cnt = $('.lab-count b');
        var dist = function () { return track.scrollWidth - (window.innerWidth - rem(80)); };
        var ht = gsap.to(track, {
          x: function () { return -dist(); }, ease: 'none',
          scrollTrigger: {
            trigger: lab, start: 'top top', end: function () { return '+=' + dist(); },
            pin: true, scrub: 1, invalidateOnRefresh: true,
            onUpdate: function (self) {
              gsap.set(bar, { scaleX: self.progress });
              cnt.textContent = '0' + Math.round(self.progress * 4);
            }
          }
        });
        gsap.fromTo('.lab-intro .ln > span', { yPercent: 115 }, {
          yPercent: 0, stagger: 0.1, duration: 1.2, ease: 'expo.out',
          scrollTrigger: { trigger: lab, start: 'top 60%' }
        });
        $$('.lab-panel').forEach(function (p) {
          gsap.fromTo(p.querySelector('.lab-img img'), { xPercent: -8 }, {
            xPercent: 8, ease: 'none',
            scrollTrigger: { trigger: p, containerAnimation: ht, start: 'left right', end: 'right left', scrub: true }
          });
          gsap.fromTo(p.querySelector('.lab-img'), { clipPath: 'inset(0% 0% 0% 100%)' }, {
            clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
            scrollTrigger: { trigger: p, containerAnimation: ht, start: 'left 95%', end: 'left 45%', scrub: true }
          });
          gsap.fromTo(p.querySelectorAll('.lab-body > *'), { x: rem(120), opacity: 0 }, {
            x: 0, opacity: 1, stagger: 0.05, ease: 'none',
            scrollTrigger: { trigger: p, containerAnimation: ht, start: 'left 80%', end: 'left 35%', scrub: true }
          });
        });
      } else {
        $$('.lab-img').forEach(function (el) {
          gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, {
            clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut',
            scrollTrigger: { trigger: el, start: 'top 85%' }
          });
        });
        gsap.fromTo('.lab-intro .ln > span', { yPercent: 115 }, {
          yPercent: 0, stagger: 0.1, duration: 1.2, ease: 'expo.out',
          scrollTrigger: { trigger: '.lab-intro', start: 'top 85%' }
        });
      }

      /* index rows */
      gsap.fromTo('.row a', { yPercent: 100 }, {
        yPercent: 0, stagger: 0.05, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: '.index-list', start: 'top 85%' }
      });

      /* ritual */
      $$('.step-img').forEach(function (el) {
        gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, {
          clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut',
          scrollTrigger: { trigger: el, start: 'top 80%' }
        });
        gsap.fromTo(el.querySelector('img'), { scale: 1.3, yPercent: -6 }, {
          scale: 1, yPercent: 6, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });

      /* outro */
      gsap.fromTo('.cta', { scale: 0, rotation: -90 }, {
        scale: 1, rotation: 0, ease: 'none',
        scrollTrigger: { trigger: '.outro-cta', start: 'top 95%', end: 'top 55%', scrub: true }
      });
      gsap.fromTo('.mq-img img', { scale: 1.5 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: '.outro', start: 'top bottom', end: 'center center', scrub: true }
      });

      /* footer wordmark */
      gsap.fromTo('.foot-mark .char', { yPercent: 100 }, {
        yPercent: 0, stagger: 0.04, ease: 'none',
        scrollTrigger: { trigger: '.site-footer', start: 'top 85%', end: 'bottom bottom', scrub: true }
      });

      return function () { lab.classList.remove('is-h'); gsap.set('.lab-track', { clearProps: 'x' }); };
    });
  }

  /* ---------- ritual numeral ---------- */
  function initRitual() {
    var track = $('.ritual-num-track');
    $$('.step').forEach(function (step, i) {
      ScrollTrigger.create({
        trigger: step, start: 'top center', end: 'bottom center',
        onToggle: function (self) {
          if (self.isActive) gsap.to(track, { yPercent: -25 * i, duration: reduce ? 0 : 0.9, ease: 'expo.out' });
        }
      });
    });
  }

  /* ---------- index : filter + hover follower ---------- */
  function initIndex() {
    var rows = $$('.row');
    var btns = $$('.index-filter button');
    var num = $('.index-num');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.dataset.filter;
        btns.forEach(function (x) { var on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
        var count = 0;
        rows.forEach(function (r) {
          var show = f === 'all' || r.dataset.cate === f;
          if (show) count++;
          r.querySelector('a').tabIndex = show ? 0 : -1;
          gsap.to(r, { height: show ? 'auto' : 0, opacity: show ? 1 : 0, borderTopWidth: show ? 1 : 0, duration: reduce ? 0 : 0.7, ease: 'expo.inOut' });
        });
        num.textContent = count < 10 ? '0' + count : count;
        gsap.delayedCall(reduce ? 0 : 0.75, function () { ScrollTrigger.refresh(); });
      });
    });

    if (!fine) return;
    var fol = $('.follower');
    var inner = $('.follower-inner');
    var imgs = rows.map(function (r) {
      var img = document.createElement('img');
      img.alt = '';
      img.src = r.querySelector('.row-thumb').getAttribute('src');
      inner.appendChild(img);
      return img;
    });
    var xTo = gsap.quickTo(fol, 'x', { duration: 0.6, ease: 'power3' });
    var yTo = gsap.quickTo(fol, 'y', { duration: 0.6, ease: 'power3' });
    var rTo = gsap.quickTo(fol, 'rotation', { duration: 0.8, ease: 'power3' });
    var lastX = 0;
    window.addEventListener('pointermove', function (e) {
      xTo(e.clientX); yTo(e.clientY);
      rTo(clamp(-14, 14, (e.clientX - lastX) * 0.6));
      lastX = e.clientX;
    });
    var cur = -1;
    rows.forEach(function (r, i) {
      r.addEventListener('pointerenter', function () {
        fol.classList.add('is-on');
        if (cur === i) return;
        if (imgs[cur]) imgs[cur].classList.remove('is-cur');
        imgs[i].classList.add('is-cur');
        gsap.fromTo(imgs[i], { yPercent: i > cur ? 30 : -30, scale: 1.2 }, { yPercent: 0, scale: 1, duration: 0.6, ease: 'expo.out' });
        cur = i;
      });
    });
    $('.index-list').addEventListener('pointerleave', function () { fol.classList.remove('is-on'); });
  }

  /* ---------- outro marquee (scroll-velocity driven) ---------- */
  function initMarquee() {
    var track = $('.mq-track');
    track.innerHTML += track.innerHTML;
    if (reduce) return;
    var x = 0, dir = 1, skew = 0, on = false;
    ScrollTrigger.create({ trigger: '.outro', start: 'top bottom', end: 'bottom top', onToggle: function (s) { on = s.isActive; } });
    var setX = gsap.quickSetter(track, 'xPercent');
    var setSkew = gsap.quickSetter(track, 'skewX', 'deg');
    gsap.ticker.add(function () {
      if (!on) return;
      var v = lenis ? lenis.velocity : 0;
      if (v > 0.5) dir = 1; else if (v < -0.5) dir = -1;
      x -= (0.04 + Math.min(Math.abs(v) * 0.03, 1)) * dir;
      if (x <= -50) x += 50;
      if (x > 0) x -= 50;
      skew += (clamp(-10, 10, -v * 0.4) - skew) * 0.1;
      setX(x);
      setSkew(skew);
    });
  }

  /* ---------- boot ---------- */
  splitChars($('.hero-word--l .chars'));
  splitChars($('.hero-word--r .chars'));
  splitChars($('.foot-mark .chars'));
  splitWords($('.philo-txt'));

  initClock();
  initCursor();
  initMagnetic();
  initTrail();
  initMotion();
  initHeader();
  initRitual();
  initIndex();
  initMarquee();

  var started = false;
  function start() {
    if (started) return;
    started = true;
    ScrollTrigger.refresh();
    playIntro();
  }
  var loaded = new Promise(function (res) {
    if (document.readyState === 'complete') res(); else window.addEventListener('load', res);
  });
  Promise.all([loaded, document.fonts ? document.fonts.ready : null]).then(start);
  setTimeout(start, 4000);
})();
