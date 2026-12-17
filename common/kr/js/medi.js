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

    ['philosophy', 'formula', 'lab', 'index', 'ritual'].forEach(function (id) {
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

  /* ==================================================================
    THREE.JS — shared
  ================================================================== */
  var heroState = { p: 0, zoom: 1 };
  var formulaState = { p: 0 };
  var useGL = (function () {
    if (reduce || !window.THREE) return false;
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  })();

  /* ---------- hero : liquid image plane ---------- */
  var HERO_VS = [
    'uniform float uBend;',
    'uniform float uTime;',
    'uniform float uVel;',
    'uniform vec2 uRes;',
    'varying vec2 vUv;',
    'varying vec2 vScreen;',
    'void main() {',
    '  vUv = uv;',
    '  vec4 w = modelMatrix * vec4(position, 1.0);',
    '  vScreen = w.xy / uRes + 0.5;',
    '  vec3 p = position;',
    '  float b = sin(uv.x * 3.14159) * sin(uv.y * 3.14159);',
    '  p.z += b * uBend;',
    '  p.z += sin(uv.y * 6.0 + uTime * 2.0) * uVel * 60.0;',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
    '}'
  ].join('\n');

  var HERO_FS = [
    'precision highp float;',
    'uniform sampler2D uTex;',
    'uniform vec2 uImg;',
    'uniform vec2 uRes;',
    'uniform vec2 uMouse;',
    'uniform float uFocus;',
    'uniform float uZoom;',
    'uniform float uHover;',
    'uniform float uTime;',
    'uniform float uVel;',
    'varying vec2 vUv;',
    'varying vec2 vScreen;',
    'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float noise(vec2 p) {',
    '  vec2 i = floor(p), f = fract(p);',
    '  f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);',
    '}',
    'vec2 cover(vec2 uv) {',
    '  float rs = uRes.x / uRes.y, ri = uImg.x / uImg.y;',
    '  vec2 s = rs < ri ? vec2(ri / rs, 1.0) : vec2(1.0, rs / ri);',
    '  vec2 off = vec2((s.x - 1.0) * uFocus, (s.y - 1.0) * 0.5);',
    '  return (uv + off) / s;',
    '}',
    'void main() {',
    '  vec2 suv = (vScreen - 0.5) / uZoom + 0.5;',
    '  vec2 asp = vec2(uRes.x / uRes.y, 1.0);',
    '  vec2 diff = (vUv - uMouse) * asp;',
    '  float d = length(diff);',
    '  float n = noise(vUv * 5.0 + uTime * 0.5);',
    '  float ring = smoothstep(0.5, 0.0, d) * uHover;',
    '  float wave = sin(d * 28.0 - uTime * 5.0) * 0.5 + 0.5;',
    '  vec2 disp = normalize(diff + 1e-5) * ring * (0.05 + wave * 0.045 + n * 0.04);',
    '  disp.y += uVel * 0.04 * sin(vUv.x * 9.0 + uTime * 3.0);',
    '  float sh = ring * 0.022 + abs(uVel) * 0.03;',
    '  float r = texture2D(uTex, cover(suv - disp * 1.25 + vec2(sh, 0.0))).r;',
    '  float g = texture2D(uTex, cover(suv - disp)).g;',
    '  float b = texture2D(uTex, cover(suv - disp * 0.75 - vec2(sh, 0.0))).b;',
    '  gl_FragColor = vec4(r, g, b, 1.0);',
    '}'
  ].join('\n');

  function initHeroGL() {
    if (!useGL) return;
    var hero = $('.hero'), stage = $('.hero-stage'), canvas = $('.hero-gl'), next = $('.philo');
    var imgEl = $('.hero-frame-img img');
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(45, 1, 10, 5000);
    var u = {
      uTex: { value: null }, uImg: { value: new THREE.Vector2(1, 1) }, uRes: { value: new THREE.Vector2(1, 1) },
      uFocus: { value: 0.5 }, uZoom: { value: 1 }, uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uHover: { value: 0 }, uTime: { value: 0 }, uVel: { value: 0 }, uBend: { value: 0 }
    };
    var mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1, 48, 48),
      new THREE.ShaderMaterial({ uniforms: u, vertexShader: HERO_VS, fragmentShader: HERO_FS })
    );
    scene.add(mesh);

    var W = 1, H = 1, fx = 0.4, fy = 0.25;
    function size() {
      W = stage.clientWidth; H = stage.clientHeight;
      renderer.setSize(W, H, false);
      var dist = 900;
      camera.aspect = W / H;
      camera.position.z = dist;
      camera.fov = 2 * Math.atan(H / 2 / dist) * 180 / Math.PI;
      camera.updateProjectionMatrix();
      u.uRes.value.set(W, H);
      u.uFocus.value = window.innerWidth <= 1024 ? 0.28 : 0.5;
      fx = parseFloat(cssVar('--fx')) / 100;
      fy = parseFloat(cssVar('--fy')) / 100;
    }
    size();
    window.addEventListener('resize', size);

    new THREE.TextureLoader().load(imgEl.currentSrc || imgEl.src, function (t) {
      t.minFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      u.uTex.value = t;
      u.uImg.value.set(t.image.width, t.image.height);
      hero.classList.add('is-gl');
    });

    var m = { x: 0, y: 0, on: false }, hov = 0, vel = 0;
    stage.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect();
      m.x = e.clientX - r.left; m.y = e.clientY - r.top; m.on = true;
    });
    stage.addEventListener('pointerleave', function () { m.on = false; });

    gsap.ticker.add(function (time) {
      if (!u.uTex.value || next.getBoundingClientRect().top <= 0) return;
      var p = heroState.p;
      var x = fx * W * (1 - p), y = fy * H * (1 - p);
      var w = W * (1 - 2 * fx) + W * 2 * fx * p;
      var h = H * (1 - 2 * fy) + H * 2 * fy * p;
      mesh.scale.set(w, h, 1);
      mesh.position.set(x + w / 2 - W / 2, H / 2 - (y + h / 2), 0);
      var inside = m.on && m.x > x && m.x < x + w && m.y > y && m.y < y + h;
      hov += ((inside ? 1 : 0) - hov) * 0.06;
      if (inside) {
        u.uMouse.value.x += ((m.x - x) / w - u.uMouse.value.x) * 0.12;
        u.uMouse.value.y += ((1 - (m.y - y) / h) - u.uMouse.value.y) * 0.12;
      }
      var v = lenis ? lenis.velocity : 0;
      vel += (clamp(-1, 1, v / 60) - vel) * 0.1;
      u.uHover.value = hov;
      u.uTime.value = time;
      u.uVel.value = vel;
      u.uZoom.value = heroState.zoom;
      u.uBend.value = Math.sin(p * Math.PI) * -260;
      renderer.render(scene, camera);
    });
  }

  /* ---------- formula : particle morph (photo → cell → sheet mask → wordmark) ---------- */
  var FORM_VS = [
    'uniform float uP;',
    'uniform float uTime;',
    'uniform float uSize;',
    'uniform float uImgSize;',
    'uniform float uDpr;',
    'uniform float uMouseStr;',
    'uniform float uVel;',
    'uniform vec2 uMouse;',
    'attribute vec3 aA;',
    'attribute vec3 aB;',
    'attribute vec3 aC;',
    'attribute vec3 aCol;',
    'attribute vec3 aPal;',
    'attribute vec4 aR;',
    'varying vec3 vCol;',
    'varying float vA;',
    'varying float vImg;',
    'float ease(float t) { return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0; }',
    'void main() {',
    '  float p0 = ease(clamp((uP - aR.x * 0.35) / 0.65, 0.0, 1.0));',
    '  float p1 = ease(clamp((uP - 1.0 - aR.y * 0.3) / 0.7, 0.0, 1.0));',
    '  float p2 = ease(clamp((uP - 2.0 - aR.z * 0.3) / 0.7, 0.0, 1.0));',
    '  vec3 pos = mix(position, aA, p0);',
    '  pos = mix(pos, aB, p1);',
    '  pos = mix(pos, aC, p2);',
    '  float tr = sin(p0 * 3.14159) * 1.4 + sin(p1 * 3.14159) + sin(p2 * 3.14159);',
    '  vec3 sw = vec3(sin(aR.z * 40.0 + uTime * 0.8), cos(aR.w * 40.0 + uTime * 0.9), sin((aR.x + aR.y) * 30.0 + uTime * 0.7));',
    '  pos += sw * tr * (0.45 + aR.z * 1.1);',
    '  pos += sw * (0.015 + abs(uVel) * 0.35) * p0;',
    '  pos += aA * sin(uTime * 1.3 + aR.x * 6.28) * 0.015 * p0 * (1.0 - p1);',
    '  pos.z += sin(pos.y * 1.8 + uTime * 1.4) * 0.08 * p1 * (1.0 - p2);',
    '  pos.z += sin(pos.x * 2.2 + uTime * 1.1) * 0.06 * (1.0 - p0);',
    '  vec4 world = modelMatrix * vec4(pos, 1.0);',
    '  vec2 d = world.xy - uMouse;',
    '  float f = smoothstep(1.3, 0.0, length(d)) * uMouseStr;',
    '  world.xy += normalize(d + 1e-4) * f * 0.75;',
    '  world.z += f * 1.2;',
    '  vec4 mv = viewMatrix * world;',
    '  gl_Position = projectionMatrix * mv;',
    '  float sz = mix(uImgSize, uSize * (0.45 + aR.w * 1.1), p0);',
    '  gl_PointSize = sz * uDpr * (10.0 / -mv.z) * (1.0 + f * 1.2);',
    '  vCol = mix(aCol, aPal, p0) + f * 0.25;',
    '  vA = mix(1.0, 0.35 + aR.z * 0.65, p0) * (0.85 + f * 0.6);',
    '  vImg = 1.0 - p0;',
    '}'
  ].join('\n');

  var FORM_FS = [
    'precision highp float;',
    'varying vec3 vCol;',
    'varying float vA;',
    'varying float vImg;',
    'void main() {',
    '  float d = length(gl_PointCoord - 0.5);',
    '  if (d > 0.5) discard;',
    '  float core = smoothstep(0.5, mix(0.05, 0.38, vImg), d);',
    '  float glow = smoothstep(0.5, 0.0, d) * 0.5 * (1.0 - vImg);',
    '  gl_FragColor = vec4(vCol + glow * 0.4, (core + glow) * vA);',
    '}'
  ].join('\n');

  var formulaStep = 0;
  function updateFormulaCaps(p) {
    var s = p < 0.5 ? 0 : p < 1.5 ? 1 : p < 2.5 ? 2 : 3;
    if (s === formulaStep) return;
    var caps = $$('.formula-caps li');
    var prev = caps[formulaStep], cur = caps[s];
    formulaStep = s;
    $('.formula-count b').textContent = '0' + (s + 1);
    gsap.killTweensOf([prev, cur]);
    prev.classList.remove('is-on');
    gsap.to(prev, { autoAlpha: 0, y: -30, duration: 0.4, ease: 'power2.in' });
    cur.classList.add('is-on');
    gsap.fromTo(cur, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.9, delay: 0.15, ease: 'expo.out' });
  }

  function textPoints(mob) {
    var tw = mob ? 900 : 1600, th = mob ? 720 : 340;
    var c = document.createElement('canvas');
    c.width = tw; c.height = th;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '330px "Instrument Serif", serif';
    if (mob) {
      ctx.fillText('MEDI', tw / 2, th * 0.27);
      ctx.fillText('HEAL', tw / 2, th * 0.75);
    } else {
      ctx.fillText('MEDIHEAL', tw / 2, th / 2);
    }
    var data = ctx.getImageData(0, 0, tw, th).data, pts = [];
    for (var y = 0; y < th; y += 2) {
      for (var x = 0; x < tw; x += 2) {
        if (data[(y * tw + x) * 4 + 3] > 128) pts.push(x, y);
      }
    }
    return { pts: pts, tw: tw, th: th };
  }

  function initFormula() {
    var sec = $('.formula'), stage = $('.formula-stage'), canvas = $('.formula-canvas');
    if (!useGL) {
      sec.classList.add('formula-fallback');
      canvas.style.display = 'none';
      return;
    }
    var img = new Image();
    img.onload = function () { buildFormula(sec, stage, canvas, img); };
    img.src = canvas.getAttribute('data-src');
  }

  function buildFormula(sec, stage, canvas, img) {
    var mob = window.innerWidth <= 1024;
    // photo grid
    var cols = mob ? 112 : 176;
    var rows = Math.round(cols * img.naturalHeight / img.naturalWidth);
    var N = cols * rows;
    var pc = document.createElement('canvas');
    pc.width = cols; pc.height = rows;
    var pctx = pc.getContext('2d');
    pctx.drawImage(img, 0, 0, cols, rows);
    var px = pctx.getImageData(0, 0, cols, rows).data;
    var Wi = mob ? 4.2 : 5.2, Hi = Wi * rows / cols;

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false });
    var dpr = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    var group = new THREE.Group();
    scene.add(group);

    var P = new Float32Array(N * 3), A = new Float32Array(N * 3), B = new Float32Array(N * 3), C = new Float32Array(N * 3);
    var COL = new Float32Array(N * 3), PAL = new Float32Array(N * 3), R = new Float32Array(N * 4);
    var rnd = Math.random, i, k;
    var palette = [[0.93, 0.91, 0.87], [0.93, 0.91, 0.87], [0.93, 0.91, 0.87], [0.37, 0.83, 0.68], [0.56, 0.83, 0.74], [0.18, 0.56, 0.45]];

    for (i = 0; i < N; i++) {
      var cx = i % cols, cy = Math.floor(i / cols);
      // P : photo
      P[i * 3] = (cx / (cols - 1) - 0.5) * Wi;
      P[i * 3 + 1] = -(cy / (rows - 1) - 0.5) * Hi;
      P[i * 3 + 2] = 0;
      COL[i * 3] = px[i * 4] / 255;
      COL[i * 3 + 1] = px[i * 4 + 1] / 255;
      COL[i * 3 + 2] = px[i * 4 + 2] / 255;
      var pal = palette[Math.floor(rnd() * palette.length)];
      PAL[i * 3] = pal[0]; PAL[i * 3 + 1] = pal[1]; PAL[i * 3 + 2] = pal[2];
      // A : cell
      var shell = rnd() < 0.78;
      var th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1);
      var r = shell ? 1.9 + (rnd() - 0.5) * 0.08 : 1.9 * Math.cbrt(rnd());
      A[i * 3] = r * Math.sin(ph) * Math.cos(th);
      A[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      A[i * 3 + 2] = r * Math.cos(ph);
    }
    // B : sheet mask
    for (i = 0; i < N;) {
      var x = (rnd() * 2 - 1) * 1.6, y = rnd() * 4.15 - 2.1, yn = y / 2.05;
      if (Math.abs(yn) > 1) continue;
      var hw = 1.55 * Math.sqrt(1 - yn * yn) * (y < 0 ? 1 + yn * 0.22 : 1);
      if (Math.abs(x) > hw) continue;
      var ex = (Math.abs(x) - 0.6) / 0.36, ey = (y - 0.45) / 0.15;
      if (ex * ex + ey * ey < 1) continue;
      var mx = x / 0.5, my = (y + 1.0) / 0.15;
      if (mx * mx + my * my < 1) continue;
      var nx = x / 0.2, ny = (y + 0.25) / 0.09;
      if (nx * nx + ny * ny < 1) continue;
      B[i * 3] = x;
      B[i * 3 + 1] = y;
      B[i * 3 + 2] = 0.6 - 0.34 * x * x - 0.07 * y * y + (rnd() - 0.5) * 0.05;
      i++;
    }
    // C : wordmark
    var tp = textPoints(mob), cnt = tp.pts.length / 2, Wt = mob ? 4.3 : 8.6;
    for (i = 0; i < N; i++) {
      k = Math.floor(rnd() * cnt) * 2;
      C[i * 3] = (tp.pts[k] / tp.tw - 0.5) * Wt + (rnd() - 0.5) * 0.01;
      C[i * 3 + 1] = -(tp.pts[k + 1] / tp.th - 0.5) * Wt * tp.th / tp.tw;
      C[i * 3 + 2] = (rnd() - 0.5) * 0.12;
    }
    for (i = 0; i < N * 4; i++) R[i] = rnd();

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('aA', new THREE.BufferAttribute(A, 3));
    geo.setAttribute('aB', new THREE.BufferAttribute(B, 3));
    geo.setAttribute('aC', new THREE.BufferAttribute(C, 3));
    geo.setAttribute('aCol', new THREE.BufferAttribute(COL, 3));
    geo.setAttribute('aPal', new THREE.BufferAttribute(PAL, 3));
    geo.setAttribute('aR', new THREE.BufferAttribute(R, 4));
    var u = {
      uP: { value: 0 }, uTime: { value: 0 }, uSize: { value: 3 }, uImgSize: { value: 3 }, uDpr: { value: dpr },
      uMouseStr: { value: 0 }, uVel: { value: 0 }, uMouse: { value: new THREE.Vector2(99, 99) }
    };
    var points = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: u, vertexShader: FORM_VS, fragmentShader: FORM_FS,
      transparent: true, depthWrite: false, depthTest: false
    }));
    points.frustumCulled = false;
    group.add(points);

    var tanH = Math.tan(THREE.MathUtils.degToRad(35 / 2));
    var hx = 1, hy = 1, H = 1;
    function size() {
      var w = stage.clientWidth;
      H = stage.clientHeight;
      renderer.setSize(w, H, false);
      camera.aspect = w / H;
      camera.position.z = Math.max(6 / (2 * tanH), (Wt + 1.4) / (2 * tanH * camera.aspect));
      camera.updateProjectionMatrix();
      hy = camera.position.z * tanH; hx = hy * camera.aspect;
      group.position.y = mob ? hy * 0.12 : 0.25;
      var pxPerUnit = H / (2 * hy);
      // photo points slightly overlap so the image reads as solid
      u.uImgSize.value = (Wi / cols) * pxPerUnit * 1.35 * (camera.position.z / 10);
      u.uSize.value = (mob ? 2.8 : 3.4) * Math.pow(camera.position.z / 10, 0.8);
    }
    size();
    window.addEventListener('resize', size);

    var m = { x: 0, y: 0, tx: 0, ty: 0, on: false }, str = 0, vel = 0;
    stage.addEventListener('pointermove', function (e) {
      var rc = stage.getBoundingClientRect();
      m.tx = ((e.clientX - rc.left) / rc.width) * 2 - 1;
      m.ty = -(((e.clientY - rc.top) / rc.height) * 2 - 1);
      m.on = true;
    });
    stage.addEventListener('pointerleave', function () { m.on = false; });

    var smoothP = 0;
    gsap.ticker.add(function (time) {
      var rect = sec.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      m.x += (m.tx - m.x) * 0.08;
      m.y += (m.ty - m.y) * 0.08;
      str += ((m.on ? 1 : 0) - str) * 0.05;
      var v = lenis ? lenis.velocity : 0;
      vel += (clamp(-1, 1, v / 50) - vel) * 0.1;
      smoothP += (formulaState.p - smoothP) * 0.12;
      var free = clamp(0, 1, smoothP) * (1 - clamp(0, 1, smoothP - 2));
      var text = clamp(0, 1, smoothP - 2);
      var cell = 1 - Math.min(1, Math.abs(smoothP - 1));
      group.rotation.y = Math.sin(time * 0.35) * 0.45 * free + m.x * (0.18 + 0.25 * free);
      group.rotation.x = -m.y * (0.12 + 0.15 * free) - 0.0 * text;
      group.rotation.z = Math.sin(time * 0.4) * 0.25 * cell;
      group.position.x = mob ? 0 : 1.1 * (1 - clamp(0, 1, smoothP));
      u.uP.value = smoothP;
      u.uTime.value = time;
      u.uVel.value = vel;
      u.uMouseStr.value = str;
      u.uMouse.value.set(m.x * hx, m.y * hy);
      renderer.render(scene, camera);
    });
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
        .fromTo('.hero-frame-img img', { scale: 1 }, { scale: 1.1, ease: 'power2.inOut', duration: 1 }, 0)
        .fromTo(heroState, { p: 0, zoom: 1 }, { p: 1, zoom: 1.1, ease: 'power2.inOut', duration: 1 }, 0)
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

      /* formula : pinned particle morph (bone → ink) */
      gsap.timeline({
        scrollTrigger: {
          trigger: '.formula', start: 'top top', end: desk ? '+=460%' : '+=380%', pin: true, scrub: 1,
          onUpdate: function () { updateFormulaCaps(formulaState.p); }
        }
      })
        .fromTo(formulaState, { p: 0 }, { p: 0, duration: 0.35 })
        .to(formulaState, { p: 1, duration: 1, ease: 'none' })
        .fromTo('.formula-stage', { backgroundColor: '#ebe8e1', color: '#111110' }, { backgroundColor: '#111110', color: '#ebe8e1', duration: 0.7, ease: 'power1.inOut' }, 0.45)
        .fromTo('.formula-glow', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.8 }, 0.6)
        .to(formulaState, { p: 1, duration: 0.35 })
        .to(formulaState, { p: 2, duration: 1, ease: 'none' })
        .to(formulaState, { p: 2, duration: 0.35 })
        .to(formulaState, { p: 3, duration: 1, ease: 'none' })
        .to('.formula-glow', { scale: 1.6, opacity: 0.6, duration: 1 }, '<')
        .to(formulaState, { p: 3, duration: 0.45 });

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
    initHeroGL();
    initFormula();
    if (reduce) { formulaState.p = 1; $('.formula').classList.add('formula-fallback'); }
    ScrollTrigger.refresh();
    playIntro();
  }
  var loaded = new Promise(function (res) {
    if (document.readyState === 'complete') res(); else window.addEventListener('load', res);
  });
  Promise.all([loaded, document.fonts ? document.fonts.ready : null]).then(start);
  setTimeout(start, 4000);
})();
