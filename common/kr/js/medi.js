/* ------------------------------------------------------------------
  MEDIHEAL Brand Landing (Portfolio)
  jQuery 3.7 / GSAP 3.11 + ScrollTrigger / Swiper 8 / Lenis 1.1
------------------------------------------------------------------ */
(function ($) {
  "use strict";

  gsap.registerPlugin(ScrollTrigger);

  var $win = $(window);
  var $body = $("body");
  var $header = $("#mediHeader");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var lenis = null;

  /* rem → px (common.css 의 html font-size 기준) */
  function rem(v) {
    return v * parseFloat(getComputedStyle(document.documentElement).fontSize);
  }

  /* ---------- 텍스트 분리 ---------- */
  /* 단어 분리 (strong 유지, 공백은 텍스트 노드로 남겨 '힘</strong>을' 이 띄어지지 않게) */
  function splitWords(el) {
    if (!el) return;
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) {
            frag.appendChild(document.createTextNode(" "));
            return;
          }
          var s = document.createElement("span");
          s.className = "word";
          s.textContent = w;
          frag.appendChild(s);
        });
        el.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        splitWords(node);
      }
    });
  }

  /* <br> 기준 줄 분리 (줄 단위 마스크 리빌용) */
  function splitLines(el) {
    el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i).map(function (l) {
      return '<span class="line"><span>' + l.trim() + "</span></span>";
    }).join("");
  }

  /* 글자 분리 */
  function splitChars(el) {
    var txt = el.textContent;
    el.textContent = "";
    txt.split("").forEach(function (ch) {
      var s = document.createElement("span");
      s.className = "char";
      s.textContent = ch;
      el.appendChild(s);
    });
  }

  /* 숫자를 자릿수별 세로 트랙으로 만든다 (0~9 한 바퀴 + 목표 숫자) */
  function buildOdometer(el) {
    var num = String(el.dataset.num);
    var suffix = el.dataset.suffix;
    el.textContent = "";
    num.split("").forEach(function (d) {
      var digit = document.createElement("span");
      var track = document.createElement("span");
      digit.className = "digit";
      digit.setAttribute("aria-hidden", "true");
      track.className = "digit-track";
      track.dataset.target = 10 + (+d);
      for (var k = 0; k < 11 + (+d); k++) {
        var n = document.createElement("span");
        n.textContent = k % 10;
        track.appendChild(n);
      }
      digit.appendChild(track);
      el.appendChild(digit);
    });
    if (suffix) {
      var sm = document.createElement("small");
      sm.setAttribute("aria-hidden", "true");
      sm.textContent = suffix;
      el.appendChild(sm);
    }
  }

  /* ---------- smooth scroll (Lenis) ---------- */
  function initLenis() {
    if (reduceMotion || typeof Lenis === "undefined") return;
    lenis = new Lenis({lerp: 0.085, wheelMultiplier: 0.9});
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  function scrollToTarget(target) {
    var el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el) return;
    if (lenis) {
      lenis.scrollTo(el, {duration: 1.6, easing: function (t) { return 1 - Math.pow(1 - t, 4); }});
    } else {
      el.scrollIntoView();
    }
  }

  /* ---------- header ---------- */
  function initHeader() {
    var lastY = 0;

    $win.on("scroll.header", function () {
      var y = window.scrollY;
      if (!$header.hasClass("is-open")) {
        $header.toggleClass("is-hide", y > 300 && y > lastY + 2);
      }
      lastY = y;
    });

    function closeMenu() {
      $header.removeClass("is-open").find(".btn-menu").attr({"aria-expanded": false, "aria-label": "메뉴 열기"});
      if (lenis) lenis.start();
      $body.css("overflow", "");
    }

    $header.find(".btn-menu").on("click", function () {
      var open = !$header.hasClass("is-open");
      if (!open) return closeMenu();
      $header.addClass("is-open");
      $(this).attr({"aria-expanded": true, "aria-label": "메뉴 닫기"});
      if (lenis) lenis.stop();
      $body.css("overflow", "hidden");
    });

    /* 앵커 스크롤 */
    $(document).on("click", 'a[href^="#medi"]', function (e) {
      var target = $(this).attr("href");
      if (!$(target).length) return;
      e.preventDefault();
      closeMenu();
      scrollToTarget(target);
    });

    /* 밝은 섹션 위에서는 헤더를 어두운 색으로 */
    gsap.utils.toArray("[data-header='light']").forEach(function (sec) {
      ScrollTrigger.create({
        trigger: sec,
        start: function () { return "top " + rem(45); },
        end: function () { return "bottom " + rem(45); },
        toggleClass: {targets: "#mediHeader", className: "is-dark"}
      });
    });

    /* 현재 섹션 메뉴 활성화 */
    $header.find(".gnb a").each(function () {
      var $a = $(this);
      var sec = document.querySelector($a.attr("href"));
      if (!sec) return;
      ScrollTrigger.create({
        trigger: sec,
        start: "top center",
        end: "bottom center",
        onToggle: function (self) { $a.toggleClass("is-active", self.isActive); }
      });
    });
  }

  /* ---------- custom cursor ---------- */
  function initCursor() {
    if (!finePointer || reduceMotion) return;
    var $cursor = $(".medi-cursor");
    var $txt = $cursor.find(".cursor-txt");
    var dot = $cursor.find(".cursor-dot")[0];
    var ring = $cursor.find(".cursor-ring")[0];
    var dotX = gsap.quickTo(dot, "x", {duration: 0.12, ease: "power3"});
    var dotY = gsap.quickTo(dot, "y", {duration: 0.12, ease: "power3"});
    var ringX = gsap.quickTo(ring, "x", {duration: 0.55, ease: "power3"});
    var ringY = gsap.quickTo(ring, "y", {duration: 0.55, ease: "power3"});
    var labels = {drag: "DRAG", view: "VIEW"};

    $("html").addClass("has-cursor");

    $win.on("mousemove.cursor", function (e) {
      dotX(e.clientX); dotY(e.clientY);
      ringX(e.clientX); ringY(e.clientY);
      $cursor.removeClass("is-hidden");
    });
    $(document).on("mouseleave", function () { $cursor.addClass("is-hidden"); });

    $(document)
      .on("mouseenter", "a, button, .magnetic", function () { $cursor.addClass("is-hover"); })
      .on("mouseleave", "a, button, .magnetic", function () { $cursor.removeClass("is-hover"); })
      .on("mouseenter", "[data-cursor]", function () {
        var label = labels[$(this).data("cursor")];
        if (!label) return;
        $txt.text(label);
        $cursor.addClass("has-label");
      })
      .on("mouseleave", "[data-cursor]", function () { $cursor.removeClass("has-label"); });
  }

  /* ---------- magnetic button ---------- */
  function initMagnetic() {
    if (!finePointer || reduceMotion) return;
    $(".magnetic").each(function () {
      var el = this;
      var xTo = gsap.quickTo(el, "x", {duration: 0.6, ease: "power3"});
      var yTo = gsap.quickTo(el, "y", {duration: 0.6, ease: "power3"});
      $(el).on("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.35);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
      }).on("mouseleave", function () {
        gsap.to(el, {x: 0, y: 0, duration: 1, ease: "elastic.out(1, 0.35)", overwrite: true});
      });
    });
  }

  /* ---------- hero gradient canvas ----------
    저해상도 캔버스에 radial gradient 블롭 4개를 그리고 CSS 로 늘려 부드러운 메시 그라디언트처럼 보이게 한다.
    히어로가 화면에 보일 때만 그린다.
  */
  function initHeroCanvas() {
    var canvas = document.querySelector(".hero-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var scale = 0.25;
    var w, h, raf = null, t = 0;
    var mouse = {x: 0.5, y: 0.5, tx: 0.5, ty: 0.5};
    var blobs = [
      {c: "63,184,166", r: 0.55, ax: 0.30, ay: 0.35, sx: 0.00021, sy: 0.00017, p: 0},
      {c: "11,92,99", r: 0.70, ax: 0.70, ay: 0.60, sx: 0.00015, sy: 0.00023, p: 2},
      {c: "228,136,156", r: 0.38, ax: 0.75, ay: 0.25, sx: 0.00026, sy: 0.00019, p: 4},
      {c: "191,232,223", r: 0.30, ax: 0.40, ay: 0.80, sx: 0.00018, sy: 0.00027, p: 1}
    ];

    function resize() {
      w = canvas.width = Math.max(2, Math.round(canvas.clientWidth * scale));
      h = canvas.height = Math.max(2, Math.round(canvas.clientHeight * scale));
    }

    function draw(time) {
      t = time || t;
      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#062a2e";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      blobs.forEach(function (b, i) {
        var x = (b.ax + Math.sin(t * b.sx + b.p) * 0.18 + (mouse.x - 0.5) * (i % 2 ? 0.2 : -0.15)) * w;
        var y = (b.ay + Math.cos(t * b.sy + b.p) * 0.16 + (mouse.y - 0.5) * (i % 2 ? -0.15 : 0.2)) * h;
        var r = b.r * Math.max(w, h);
        var g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, "rgba(" + b.c + ",0.55)");
        g.addColorStop(1, "rgba(" + b.c + ",0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });
    }

    function loop(time) {
      draw(time);
      raf = requestAnimationFrame(loop);
    }

    resize();
    draw(0);
    $win.on("resize.heroCanvas", function () { resize(); draw(); });

    if (reduceMotion) return;

    $(".hero-sec").on("mousemove", function (e) {
      mouse.tx = e.clientX / window.innerWidth;
      mouse.ty = e.clientY / window.innerHeight;
    });

    ScrollTrigger.create({
      trigger: ".hero-sec",
      start: "top bottom",
      end: "bottom top",
      onToggle: function (self) {
        if (self.isActive && !raf) {
          raf = requestAnimationFrame(loop);
        } else if (!self.isActive && raf) {
          cancelAnimationFrame(raf);
          raf = null;
        }
      }
    });
  }

  /* ---------- hero mouse parallax + idle float ---------- */
  function initHeroParallax() {
    if (reduceMotion) return;

    /* 카드 자체 회전은 CSS transform 이므로 float 은 margin-top 으로 주어 충돌을 피한다 */
    gsap.to(".obj-main", {marginTop: -rem(24), duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1});
    gsap.to(".obj-back", {marginTop: rem(20), duration: 4, ease: "sine.inOut", yoyo: true, repeat: -1});
    gsap.to(".obj-sub", {marginTop: -rem(16), duration: 3.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 0.6});

    if (!finePointer) return;
    var layers = [
      {el: ".obj-main", depth: 40},
      {el: ".obj-back", depth: -70},
      {el: ".obj-sub", depth: 90},
      {el: ".obj-glow", depth: 20},
      {el: ".word-medi .chars", depth: -18},
      {el: ".word-heal .chars", depth: 18}
    ].map(function (l) {
      return {
        x: gsap.quickTo(l.el, "x", {duration: 1.2, ease: "power3"}),
        y: gsap.quickTo(l.el, "y", {duration: 1.2, ease: "power3"}),
        d: l.depth
      };
    });

    $(".hero-sec").on("mousemove", function (e) {
      var nx = e.clientX / window.innerWidth - 0.5;
      var ny = e.clientY / window.innerHeight - 0.5;
      layers.forEach(function (l) {
        l.x(nx * rem(l.d));
        l.y(ny * rem(l.d));
      });
    });
  }

  /* ---------- loader + hero intro ---------- */
  function playIntro() {
    var $count = $(".loader-count b");

    function done() {
      $body.removeClass("is-loading");
      $(".medi-loader").remove();
      if (lenis) lenis.start();
      ScrollTrigger.refresh();
    }

    if (reduceMotion) {
      done();
      return;
    }

    gsap.set(".hero-word .char", {yPercent: 110});
    gsap.set(".hero-obj", {scale: 0.4, rotate: -30, autoAlpha: 0});
    gsap.set(".hero-cap, .hero-copy, .hero-sec .scroll-down", {autoAlpha: 0, y: 30});
    gsap.set(".hero-canvas", {autoAlpha: 0});

    var counter = {v: 0};
    var tl = gsap.timeline({onComplete: done});

    tl.to(".loader-logo", {opacity: 1, duration: 0.6, ease: "power2.out"})
      .to(counter, {
        v: 100, duration: 1.4, ease: "power2.inOut",
        onUpdate: function () { $count.text(Math.round(counter.v)); }
      }, 0.1)
      .to(".loader-bar i", {scaleX: 1, duration: 1.4, ease: "power2.inOut"}, 0.1)
      .to(".medi-loader .loader-inner", {y: -rem(40), autoAlpha: 0, duration: 0.5, ease: "power2.in"}, "+=0.1")
      .fromTo(".medi-loader", {clipPath: "inset(0% 0% 0% 0%)"}, {clipPath: "inset(0% 0% 100% 0%)", duration: 1, ease: "expo.inOut"}, "-=0.2")
      .to(".hero-canvas", {autoAlpha: 1, duration: 1.6, ease: "power2.out"}, "-=0.7")
      .to(".hero-word .char", {yPercent: 0, duration: 1.3, ease: "expo.out", stagger: 0.06}, "-=1.3")
      .to(".hero-obj", {scale: 1, rotate: 0, autoAlpha: 1, duration: 1.6, ease: "expo.out"}, "-=1.1")
      .to(".hero-cap, .hero-copy, .hero-sec .scroll-down", {autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08}, "-=1.1");
  }

  /* ---------- product swiper ---------- */
  function initProduct() {
    var swiper = new Swiper(".product-slider", {
      slidesPerView: "auto",
      spaceBetween: rem(24),
      speed: 700,
      watchOverflow: true,
      scrollbar: {el: ".product-slider .swiper-scrollbar", draggable: true},
      navigation: {
        prevEl: ".product-slider .swiper-button-prev",
        nextEl: ".product-slider .swiper-button-next"
      },
      on: {
        resize: function (s) { s.params.spaceBetween = rem(24); }
      }
    });

    $(".product-tab .tab-btn").on("click", function () {
      var $btn = $(this);
      var filter = $btn.data("filter");
      if ($btn.hasClass("is-active")) return;

      $btn.addClass("is-active").attr("aria-selected", true)
        .siblings().removeClass("is-active").attr("aria-selected", false);

      var $items = $(".product-item");
      $items.each(function () {
        var match = filter === "all" || $(this).data("cate") === filter;
        $(this).toggleClass("is-hide", !match);
      });

      swiper.update();
      swiper.slideTo(0, 0);

      if (!reduceMotion) {
        gsap.fromTo($items.not(".is-hide"),
          {y: 40, autoAlpha: 0},
          {y: 0, autoAlpha: 1, duration: 0.7, ease: "power3.out", stagger: 0.06, overwrite: true});
      }
    });

    return swiper;
  }

  /* ---------- routine step ---------- */
  function initRoutine() {
    var $imgs = $(".routine-img");
    var $dots = $(".routine-dots li");
    var $steps = $(".step-item");

    function setStep(i) {
      $imgs.removeClass("is-on").eq(i).addClass("is-on");
      $dots.removeClass("is-on").eq(i).addClass("is-on");
      $steps.removeClass("is-on").eq(i).addClass("is-on");
    }
    setStep(0);

    $steps.each(function (i) {
      ScrollTrigger.create({
        trigger: this,
        start: "top 60%",
        end: "bottom 60%",
        onEnter: function () { setStep(i); },
        onEnterBack: function () { setStep(i); }
      });
    });
  }

  /* ---------- product 3D tilt ---------- */
  function initProductTilt() {
    if (!finePointer || reduceMotion) return;
    $(".product-item").each(function () {
      var item = this;
      $(item).on("mousemove", function (e) {
        var r = item.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(item, {rotationY: px * 14, rotationX: -py * 14, transformPerspective: 900, duration: 0.5, ease: "power2.out"});
      }).on("mouseleave", function () {
        gsap.to(item, {rotationY: 0, rotationX: 0, duration: 0.8, ease: "elastic.out(1, 0.5)"});
      });
    });
  }

  /* ---------- 스크롤 속도에 반응하는 마키 ---------- */
  function initMarquee() {
    if (!lenis) return;
    var $mq = $(".outro-sec .marquee").addClass("is-js");
    var track = $mq.find(".marquee-track")[0];
    var x = 0, skew = 0, running = false;

    function tick() {
      var v = lenis.velocity || 0;
      var half = track.scrollWidth / 2;
      x -= 1 + Math.min(Math.abs(v), 60) * 0.35;
      if (x <= -half) x += half;
      skew += (gsap.utils.clamp(-14, 14, v * 0.5) - skew) * 0.1;
      gsap.set(track, {x: x, skewX: skew});
    }

    ScrollTrigger.create({
      trigger: ".outro-sec",
      start: "top bottom",
      end: "bottom top",
      onToggle: function (self) {
        if (self.isActive && !running) { gsap.ticker.add(tick); running = true; }
        else if (!self.isActive && running) { gsap.ticker.remove(tick); running = false; }
      }
    });
  }

  /* ---------- scroll motion ----------
    GSAP 3.11 에는 ScrollTrigger.sort() 가 없으므로
    pin 트리거는 페이지 위쪽부터 refreshPriority 를 높게 주어 순서대로 계산되게 한다.
    (hero 40 > story 35 > value 30 > ingredient 20 > routine 10 > 나머지 0)
  */
  function initMotion() {
    var mm = gsap.matchMedia();

    mm.add({
      isDesk: "(min-width: 1025px)",
      isMo: "(max-width: 1024px)",
      motion: "(prefers-reduced-motion: no-preference)"
    }, function (ctx) {
      var c = ctx.conditions;

      /* 1. hero : 단어가 양옆으로 갈라지고 → 모델 프레임이 작게 등장 → 전체 화면으로 확장 */
      if (c.motion) {
        var small = c.isDesk ? "inset(28% 37% 28% 37% round 24px)" : "inset(30% 18% 30% 18% round 20px)";
        gsap.timeline({
          defaults: {ease: "none"},
          scrollTrigger: {trigger: ".hero-sec", start: "top top", end: "+=220%", pin: ".hero-stage", scrub: 1, refreshPriority: 40}
        })
          .to(".word-medi", {xPercent: -70, duration: 1}, 0)
          .to(".word-heal", {xPercent: 70, duration: 1}, 0)
          .to(".hero-cap, .hero-copy, .hero-sec .scroll-down", {autoAlpha: 0, y: -rem(40), duration: 0.4}, 0)
          .to(".hero-obj", {scale: 0.35, rotate: -35, yPercent: -60, autoAlpha: 0, duration: 0.8}, 0)
          .fromTo(".hero-expand", {clipPath: "inset(50% 50% 50% 50% round 24px)"}, {clipPath: small, duration: 0.5}, 0.35)
          .fromTo(".expand-img img", {scale: 1.5}, {scale: 1, duration: 1.6}, 0.35)
          .fromTo(".hero-expand", {clipPath: small}, {clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 0.9, ease: "power2.inOut", immediateRender: false}, 1)
          .from(".expand-eyebrow", {autoAlpha: 0, y: rem(20), duration: 0.25}, 1.75)
          .from(".expand-tit .line span", {yPercent: 110, stagger: 0.12, duration: 0.4, ease: "power3.out"}, 1.8)
          .to({}, {duration: 0.4});
      }

      /* 2. story : 양 끝까지 흩어진 작은 단어가 가운데로 모이며 문장이 되고 → 한글 문장 하이라이트 */
      if (c.motion) {
        var words = gsap.utils.toArray(".spread-word");
        var spreadX = function (i, el) {
          var margin = rem(c.isDesk ? 60 : 20);
          var step = (window.innerWidth - margin * 2) / (words.length - 1);
          var center = el.parentNode.offsetLeft + el.offsetLeft + el.offsetWidth / 2;
          return margin + step * i - center;
        };

        gsap.timeline({
          defaults: {ease: "none"},
          scrollTrigger: {trigger: ".story-pin", start: "top top", end: "+=220%", pin: true, scrub: 0.8, invalidateOnRefresh: true, refreshPriority: 35}
        })
          /* invalidateOnRefresh 와 from() 을 함께 쓰면 새로고침 때 끝값이 흩어진 상태로 기록되므로 fromTo 로 고정 */
          .fromTo(".story-line", {scaleY: 0}, {scaleY: 1, duration: 0.4}, 0)
          .fromTo(words, {x: spreadX, scale: 0.18}, {x: 0, scale: 1, duration: 1.2, ease: "power2.inOut"}, 0)
          .fromTo(".story-pin .inner", {autoAlpha: 0, y: rem(80)}, {autoAlpha: 1, y: 0, duration: 0.4}, 1)
          .to(".story-txt .word", {opacity: 1, stagger: 0.08, duration: 0.3}, 1.3)
          .to(".story-sec .float-1", {y: -rem(c.isDesk ? 200 : 60), duration: 3}, 0)
          .to(".story-sec .float-2", {y: -rem(c.isDesk ? 140 : 40), duration: 3}, 0)
          .to(".story-sec .float-3", {y: -rem(c.isDesk ? 240 : 60), duration: 3}, 0)
          .to({}, {duration: 0.3});

        gsap.from(".story-sec .float-img", {
          scale: 0, duration: 1.2, ease: "back.out(1.6)", stagger: 0.15,
          scrollTrigger: {trigger: ".story-sec", start: "top 70%"}
        });
      } else {
        gsap.set(".story-txt .word", {opacity: 1});
      }

      /* 2-1. value : 전체 화면 이미지 위로 카드가 아래에서 올라와 차례로 쌓인다 */
      if (c.motion) {
        var valueSec = document.querySelector(".value-sec");
        var cards = gsap.utils.toArray(".value-card");
        var rot = [-5, 4, -2];
        valueSec.classList.add("is-stack");
        gsap.set(cards, {yPercent: 160, filter: "brightness(1)", rotate: function (i) { return rot[i] * 3; }});

        var vtl = gsap.timeline({
          defaults: {ease: "none"},
          scrollTrigger: {trigger: ".value-sec", start: "top top", end: "+=" + (cards.length * 100) + "%", pin: ".value-stage", scrub: 1, refreshPriority: 30}
        });
        vtl.fromTo(".value-bg img", {scale: 1.35}, {scale: 1, duration: cards.length + 0.5}, 0)
          .from(".value-tit", {autoAlpha: 0, scale: 0.85, duration: 0.6}, 0);
        cards.forEach(function (card, i) {
          vtl.to(card, {yPercent: 0, rotate: rot[i], duration: 1, ease: "power2.out"}, i + 0.2);
          if (i > 0) {
            vtl.to(cards[i - 1], {scale: 0.9, yPercent: -5, filter: "brightness(0.92)", duration: 1}, i + 0.2);
          }
        });
        vtl.to(".value-tit", {autoAlpha: 0.25, duration: 0.6}, 0.8);
      }

      /* 섹션 제목 : 줄 단위 마스크 리빌 */
      if (c.motion) {
        gsap.utils.toArray(".product-sec .sec-tit, .routine-sec .sec-tit, .number-sec .sec-tit").forEach(function (t) {
          gsap.from(t.querySelectorAll(".line > span"), {
            yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.1,
            scrollTrigger: {trigger: t, start: "top 88%"}
          });
        });
        gsap.from(".number-sec .sec-label", {y: 30, autoAlpha: 0, duration: 0.8, scrollTrigger: {trigger: ".number-sec", start: "top 80%"}});
      }

      /* 2-2. number : 오도미터 */
      if (c.motion) {
        gsap.utils.toArray(".number-item").forEach(function (item, i) {
          var tracks = item.querySelectorAll(".digit-track");
          gsap.timeline({scrollTrigger: {trigger: ".number-list", start: "top 80%"}})
            .from(item, {y: rem(60), autoAlpha: 0, duration: 0.9, ease: "power3.out"}, i * 0.12)
            .to(tracks, {
              yPercent: function (j, el) { return -100 * (+el.dataset.target) / el.children.length; },
              duration: 1.8, ease: "power4.out", stagger: 0.12
            }, i * 0.12 + 0.1);
        });
      }

      /* 3. ingredient */
      if (c.motion && c.isDesk) {
        var sec = document.querySelector(".ingredient-sec");
        var track = sec.querySelector(".ingredient-track");
        var firstTxt = sec.querySelector(".ingredient-panel .panel-txt");
        var dist = function () { return track.scrollWidth - window.innerWidth; };

        sec.classList.add("is-horizontal");
        gsap.set(firstTxt, {autoAlpha: 0, y: 60});

        gsap.timeline({
          scrollTrigger: {
            trigger: sec,
            start: "top top",
            end: function () { return "+=" + (dist() + window.innerHeight * 0.6); },
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            refreshPriority: 20
          }
        })
          .to(".ingredient-head", {autoAlpha: 0, y: -60, duration: 0.5})
          .to(firstTxt, {autoAlpha: 1, y: 0, duration: 0.5}, "-=0.25")
          .to(track, {x: function () { return -dist(); }, duration: 3, ease: "none"})
          .to(".ingredient-panel .panel-bg img", {xPercent: 12, duration: 3, ease: "none"}, "<")
          .to(".ingredient-panel .panel-product", {rotate: -6, duration: 3, ease: "none"}, "<")
          .to(".ingredient-progress i", {scaleX: 1, duration: 3, ease: "none"}, "<");
      } else if (c.motion) {
        gsap.from(".ingredient-head > *", {
          y: 40, autoAlpha: 0, duration: 1, stagger: 0.1,
          scrollTrigger: {trigger: ".ingredient-head", start: "top 80%"}
        });
        gsap.utils.toArray(".ingredient-panel").forEach(function (panel) {
          gsap.timeline({scrollTrigger: {trigger: panel, start: "top 70%"}})
            .from(panel.querySelector(".panel-txt"), {y: 60, autoAlpha: 0, duration: 1, ease: "power3.out"})
            .from(panel.querySelector(".panel-product"), {y: 100, rotate: 0, autoAlpha: 0, duration: 1.2, ease: "expo.out"}, "-=0.7");
        });
      }

      /* 4. product */
      if (c.motion) {
        gsap.utils.toArray(".product-sec .sec-label, .product-tab").forEach(function (el) {
          gsap.from(el, {y: 50, autoAlpha: 0, duration: 1, ease: "power3.out", scrollTrigger: {trigger: el, start: "top 88%"}});
        });
        gsap.from(".product-item", {
          x: rem(160), autoAlpha: 0, duration: 1.2, ease: "expo.out", stagger: 0.08,
          scrollTrigger: {trigger: ".product-slider", start: "top 85%"}
        });
      }

      /* 5. routine : 데스크톱은 이미지 고정, 모바일은 CSS sticky */
      if (c.isDesk) {
        var visual = document.querySelector(".routine-visual");
        var offset = function () { return (window.innerHeight - visual.offsetHeight) / 2; };
        ScrollTrigger.create({
          trigger: visual,
          start: function () { return "top " + offset(); },
          endTrigger: ".step-list",
          end: function () { return "bottom " + (offset() + visual.offsetHeight); },
          pin: true,
          pinSpacing: false,
          invalidateOnRefresh: true,
          refreshPriority: 10
        });
      }
      if (c.motion) {
        gsap.utils.toArray(".routine-sec .sec-label").forEach(function (el) {
          gsap.from(el, {y: 50, autoAlpha: 0, duration: 1, ease: "power3.out", scrollTrigger: {trigger: el, start: "top 88%"}});
        });
        gsap.fromTo(".routine-visual",
          {clipPath: "inset(30% 20% 30% 20% round " + rem(300) + "px)"},
          {clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1.4, ease: "expo.out",
            scrollTrigger: {trigger: ".routine-sec", start: "top 70%"}});
      }

      /* 4-1. pattern : 기울어진 제품 띠가 줄마다 반대 방향으로 흐른다 */
      if (c.motion) {
        var dirs = [-14, 12, -18];
        gsap.utils.toArray(".pattern-row").forEach(function (row, i) {
          gsap.fromTo(row, {xPercent: dirs[i] * -0.4}, {
            xPercent: dirs[i], ease: "none",
            scrollTrigger: {trigger: ".pattern-sec", start: "top bottom", end: "bottom top", scrub: 0.6}
          });
        });
        gsap.from(".pattern-copy span", {
          yPercent: 60, autoAlpha: 0, duration: 1.2, ease: "expo.out", stagger: 0.12,
          scrollTrigger: {trigger: ".pattern-sec", start: "top 60%"}
        });
      }

      /* footer : 거대한 워드마크가 글자별로 올라온다 */
      if (c.motion) {
        gsap.from(".footer-mark .char", {
          yPercent: 100, duration: 1.2, ease: "expo.out", stagger: 0.05,
          scrollTrigger: {trigger: ".medi-footer", start: "top 85%"}
        });
      }

      /* 6. outro */
      if (c.motion) {
        gsap.fromTo(".outro-bg", {yPercent: -8}, {
          yPercent: 8, ease: "none",
          scrollTrigger: {trigger: ".outro-sec", start: "top bottom", end: "bottom top", scrub: true}
        });
        gsap.timeline({scrollTrigger: {trigger: ".outro-sec", start: "top 55%"}})
          .from(".outro-tit .line span", {yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.12})
          .from(".outro-sec .btn-outline", {y: 30, autoAlpha: 0, duration: 0.8, ease: "power3.out"}, "-=0.7");
      }

      return function () {
        document.querySelector(".ingredient-sec").classList.remove("is-horizontal");
        document.querySelector(".value-sec").classList.remove("is-stack");
      };
    });
  }

  /* ---------- init ---------- */
  $(function () {
    splitWords(document.querySelector(".story-txt"));
    document.querySelectorAll(".hero-word .chars").forEach(splitChars);
    if (!reduceMotion) document.querySelectorAll(".number-sec .num").forEach(buildOdometer);
    document.querySelectorAll(".product-sec .sec-tit, .routine-sec .sec-tit, .number-sec .sec-tit").forEach(splitLines);
    document.querySelectorAll(".footer-mark .chars").forEach(splitChars);
    initLenis();
    initHeader();
    initCursor();
    initMagnetic();
    initHeroCanvas();
    initHeroParallax();
    initProduct();
    initProductTilt();
    initRoutine();
    initMotion();
    initMarquee();
  });

  /* 이미지까지 로드된 뒤 인트로 재생 (최대 4초 대기) */
  var started = false;
  function start() {
    if (started) return;
    started = true;
    ScrollTrigger.refresh();
    playIntro();
  }
  $win.on("load", start);
  setTimeout(start, 4000);
})(jQuery);
