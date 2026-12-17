/* ------------------------------------------------------------------
  MEDIHEAL Brand Landing (Portfolio)
  jQuery 3.7 / GSAP 3.11 + ScrollTrigger / Swiper 8
------------------------------------------------------------------ */
(function ($) {
  "use strict";

  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

  var $win = $(window);
  var $body = $("body");
  var $header = $("#mediHeader");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* rem → px (common.css 의 html font-size 기준) */
  function rem(v) {
    return v * parseFloat(getComputedStyle(document.documentElement).fontSize);
  }

  /* ---------- story 텍스트 단어 분리 (strong 유지) ---------- */
  function splitWords(el) {
    var nodes = Array.prototype.slice.call(el.childNodes);
    nodes.forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        /* 공백은 텍스트 노드로 남겨 '힘</strong>을' 처럼 붙은 조사가 띄어지지 않게 한다 */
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

  /* ---------- header ---------- */
  function initHeader() {
    var lastY = 0;

    $win.on("scroll.header", function () {
      var y = window.scrollY;
      $header.toggleClass("is-scrolled", y > 50);
      if (!$header.hasClass("is-open")) {
        $header.toggleClass("is-hide", y > 300 && y > lastY);
      }
      lastY = y;
    });

    $header.find(".btn-menu").on("click", function () {
      var open = !$header.hasClass("is-open");
      $header.toggleClass("is-open", open);
      $(this).attr({"aria-expanded": open, "aria-label": open ? "메뉴 닫기" : "메뉴 열기"});
      $body.css("overflow", open ? "hidden" : "");
    });

    /* 앵커 스크롤 */
    $(document).on("click", 'a[href^="#medi"]', function (e) {
      var target = $(this).attr("href");
      if (!$(target).length) return;
      e.preventDefault();
      $header.removeClass("is-open").find(".btn-menu").attr({"aria-expanded": false, "aria-label": "메뉴 열기"});
      $body.css("overflow", "");
      gsap.to(window, {duration: reduceMotion ? 0 : 1.2, ease: "power3.inOut", scrollTo: {y: target, autoKill: false}});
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
        onToggle: function (self) {
          $a.toggleClass("is-active", self.isActive);
        }
      });
    });
  }

  /* ---------- loader + visual intro ---------- */
  function playIntro() {
    var splits = ".visual-sec .split";

    if (reduceMotion) {
      $(".medi-loader").remove();
      $body.removeClass("is-loading");
      return;
    }

    gsap.set(splits, {yPercent: 110});
    gsap.set(".visual-sec .visual-img", {scale: 1.25});
    gsap.set(".visual-sec .scroll-down", {autoAlpha: 0});

    var tl = gsap.timeline({
      onComplete: function () {
        $body.removeClass("is-loading");
        ScrollTrigger.refresh();
      }
    });

    tl.to(".loader-logo", {opacity: 1, duration: 0.6, ease: "power2.out"})
      .to(".loader-bar i", {scaleX: 1, duration: 0.9, ease: "power2.inOut"}, "-=0.2")
      .to(".medi-loader", {yPercent: -100, duration: 1, ease: "expo.inOut"}, "+=0.1")
      .to(".visual-sec .visual-img", {scale: 1, duration: 1.8, ease: "expo.out"}, "-=0.6")
      .to(splits, {yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.12}, "-=1.5")
      .to(".visual-sec .scroll-down", {autoAlpha: 1, duration: 0.6}, "-=0.6")
      .add(function () {
        $(".medi-loader").remove();
      });
  }

  /* ---------- product swiper ---------- */
  function initProduct() {
    var swiper = new Swiper(".product-slider", {
      slidesPerView: "auto",
      spaceBetween: rem(24),
      speed: 700,
      grabCursor: true,
      watchOverflow: true,
      scrollbar: {el: ".product-slider .swiper-scrollbar", draggable: true},
      navigation: {
        prevEl: ".product-slider .swiper-button-prev",
        nextEl: ".product-slider .swiper-button-next"
      },
      on: {
        resize: function (s) {
          s.params.spaceBetween = rem(24);
        }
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

  /* ---------- scroll motion ----------
    GSAP 3.11 에는 ScrollTrigger.sort() 가 없으므로
    pin 트리거는 페이지 위쪽부터 refreshPriority 를 높게 주어 순서대로 계산되게 한다.
    (visual 40 > story 30 > ingredient 20 > routine 10 > 나머지 0)
  */
  function initMotion() {
    var mm = gsap.matchMedia();

    mm.add({
      isDesk: "(min-width: 1025px)",
      isMo: "(max-width: 1024px)",
      motion: "(prefers-reduced-motion: no-preference)"
    }, function (ctx) {
      var c = ctx.conditions;

      /* 1. visual */
      if (c.motion && c.isDesk) {
        gsap.timeline({
          scrollTrigger: {trigger: ".visual-sec", start: "top top", end: "+=70%", pin: true, scrub: 0.8, refreshPriority: 40}
        })
          .to(".visual-frame", {clipPath: "inset(7% 5% 7% 5% round " + rem(40) + "px)", ease: "none"}, 0)
          .to(".visual-img", {scale: 1.12, ease: "none"}, 0)
          .to(".visual-txt > *", {y: -rem(120), autoAlpha: 0, stagger: 0.05, ease: "none"}, 0)
          .to(".visual-sec .scroll-down", {autoAlpha: 0, ease: "none"}, 0);
      } else if (c.motion) {
        gsap.to(".visual-img", {
          yPercent: 15, ease: "none",
          scrollTrigger: {trigger: ".visual-sec", start: "top top", end: "bottom top", scrub: true}
        });
      }

      /* 2. story : 단어 하이라이트 */
      if (c.motion) {
        gsap.timeline({
          scrollTrigger: {trigger: ".story-pin", start: "top top", end: "+=150%", pin: true, scrub: 0.6, refreshPriority: 30}
        })
          .from(".story-sec .sec-label", {autoAlpha: 0, y: 30, duration: 0.3})
          .to(".story-txt .word", {opacity: 1, stagger: 0.1, duration: 0.3, ease: "none"})
          .to(".story-sec .float-1", {y: -rem(c.isDesk ? 160 : 60), duration: 3}, 0)
          .to(".story-sec .float-2", {y: -rem(c.isDesk ? 120 : 40), duration: 3}, 0)
          .to(".story-sec .float-3", {y: -rem(c.isDesk ? 200 : 60), duration: 3}, 0);

        gsap.from(".story-sec .float-img", {
          scale: 0, duration: 1.2, ease: "back.out(1.6)", stagger: 0.15,
          scrollTrigger: {trigger: ".story-sec", start: "top 70%"}
        });

        gsap.from(".value-item", {
          y: 80, autoAlpha: 0, duration: 1, ease: "power3.out", stagger: 0.15,
          scrollTrigger: {trigger: ".value-list", start: "top 85%"}
        });
      } else {
        gsap.set(".story-txt .word", {opacity: 1});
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
          .to(".ingredient-panel .panel-product", {rotate: -6, duration: 3, ease: "none"}, "<");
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
        gsap.utils.toArray(".product-sec .sec-label, .product-sec .sec-tit, .product-tab").forEach(function (el) {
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
        gsap.utils.toArray(".routine-sec .sec-label, .routine-sec .sec-tit").forEach(function (el) {
          gsap.from(el, {y: 50, autoAlpha: 0, duration: 1, ease: "power3.out", scrollTrigger: {trigger: el, start: "top 88%"}});
        });
        gsap.from(".routine-visual", {
          clipPath: "inset(30% 20% 30% 20% round " + rem(300) + "px)", duration: 1.4, ease: "expo.out",
          scrollTrigger: {trigger: ".routine-sec", start: "top 70%"}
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
      };
    });
  }

  /* ---------- init ---------- */
  $(function () {
    splitWords(document.querySelector(".story-txt"));
    initHeader();
    initProduct();
    initRoutine();
    initMotion();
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
