/* ============================================================
   SIDDS STUDIO — interactions
   Vanilla, no dependencies. All scroll work runs through one
   rAF-throttled listener so the page stays at 60fps.
   ============================================================ */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ── Preloader ───────────────────────────────────────── */
  var preloader = $('#preloader');
  function dismissPreloader() {
    if (!preloader) return;
    preloader.classList.add('is-done');
    document.body.classList.remove('is-locked');
    setTimeout(function () { preloader.remove(); }, 700);
  }
  document.body.classList.add('is-locked');
  window.addEventListener('load', function () {
    setTimeout(dismissPreloader, reduced ? 0 : 550);
  });
  // Never trap the page if `load` is slow or never fires.
  setTimeout(dismissPreloader, 3500);

  /* ── Split hero headline into animated characters ────── */
  $$('[data-split]').forEach(function (el) {
    if (reduced) return;
    var delay = 0.35;
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (token) {
            if (!token) return;
            if (/^\s+$/.test(token)) { frag.appendChild(document.createTextNode(' ')); return; }
            var word = document.createElement('span');
            word.className = 'word';
            token.split('').forEach(function (ch) {
              var span = document.createElement('span');
              span.className = 'char';
              span.textContent = ch;
              span.style.animationDelay = delay.toFixed(3) + 's';
              delay += 0.028;
              word.appendChild(span);
            });
            frag.appendChild(word);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.classList.contains('grad')) {
          // Do NOT split gradient text. `background-clip: text` masks against
          // the element's own glyphs, and any descendant that creates a
          // stacking context (our per-char transform) drops out of that mask,
          // which renders the whole phrase invisible. Animate it as one unit.
          child.classList.add('split-unit');
          child.style.animationDelay = delay.toFixed(3) + 's';
          delay += 0.22;
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    walk(el);
  });

  /* ── Scroll reveal ───────────────────────────────────── */
  var revealables = $$('.reveal');
  if ('IntersectionObserver' in window && !reduced) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealables.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ── Animated counters ───────────────────────────────── */
  function runCounter(el) {
    var target   = parseFloat(el.dataset.count);
    var suffix   = el.dataset.suffix || '';
    var decimals = parseInt(el.dataset.decimals || '0', 10);
    var duration = 1500;
    var start    = null;

    if (reduced) { el.textContent = target.toFixed(decimals) + suffix; return; }

    function step(now) {
      if (start === null) start = now;
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window) {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { countObserver.observe(el); });
  } else {
    counters.forEach(runCounter);
  }

  /* ── Header state, scroll progress, parallax, to-top ─── */
  var header   = $('#header');
  var progress = $('#progress');
  var toTop    = $('#toTop');
  var parallaxEls = $$('[data-parallax]');
  var navLinks = $$('.nav__link');
  var sections = navLinks
    .map(function (link) { return $(link.getAttribute('href')); })
    .filter(Boolean);

  var lastY = window.scrollY;
  var ticking = false;

  function onScrollFrame() {
    var y = window.scrollY;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;

    header.classList.toggle('is-stuck', y > 40);
    // Hide the header when scrolling down past the hero, show on scroll up.
    header.classList.toggle('is-hidden', y > 520 && y > lastY && !document.body.classList.contains('is-locked'));

    if (progress) progress.style.transform = 'scaleX(' + (docHeight > 0 ? y / docHeight : 0) + ')';
    if (toTop) toTop.classList.toggle('is-on', y > 700);

    if (!reduced) {
      parallaxEls.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        var offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * parseFloat(el.dataset.parallax);
        el.style.transform = 'translate3d(0,' + (-offset).toFixed(2) + 'px,0)';
      });
    }

    // Active nav link
    var current = null;
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.35) current = section.id;
    });
    navLinks.forEach(function (link) {
      link.classList.toggle('is-active', current !== null && link.getAttribute('href') === '#' + current);
    });

    lastY = y;
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(onScrollFrame); ticking = true; }
  }, { passive: true });
  onScrollFrame();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ── Mobile menu ─────────────────────────────────────── */
  var burger = $('#burger');
  var mobileMenu = $('#mobileMenu');

  function setMenu(open) {
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('is-locked', open);
  }

  if (burger && mobileMenu) {
    burger.addEventListener('click', function () {
      setMenu(!mobileMenu.classList.contains('is-open'));
    });
    $$('.mobile-menu a').forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) setMenu(false);
    });
  }

  /* ── Timetable tabs ──────────────────────────────────── */
  var tabs = $$('.tab');
  var pill = $('#tabPill');
  var days = $$('.schedule__day');

  function movePill(tab) {
    if (!pill || !tab) return;
    pill.style.width = tab.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + tab.offsetLeft + 'px)';
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      movePill(tab);
      days.forEach(function (day) {
        day.classList.toggle('is-active', day.dataset.day === tab.dataset.day);
      });
    });
  });
  movePill($('.tab.is-active'));
  window.addEventListener('resize', function () { movePill($('.tab.is-active')); });

  /* ── Reviews slider ──────────────────────────────────── */
  var track = $('#sliderTrack');
  if (track) {
    var quotes = $$('.quote', track);
    var dotsWrap = $('#sliderDots');
    var index = 0;
    var autoplay;

    quotes.forEach(function (_, i) {
      var dot = document.createElement('button');
      dot.setAttribute('aria-label', 'Review ' + (i + 1));
      dot.addEventListener('click', function () { goTo(i); restart(); });
      dotsWrap.appendChild(dot);
    });
    var dots = $$('button', dotsWrap);

    function goTo(i) {
      index = (i + quotes.length) % quotes.length;
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      dots.forEach(function (d, di) { d.classList.toggle('is-active', di === index); });
    }
    function restart() {
      clearInterval(autoplay);
      if (!reduced) autoplay = setInterval(function () { goTo(index + 1); }, 6500);
    }

    $('#nextBtn').addEventListener('click', function () { goTo(index + 1); restart(); });
    $('#prevBtn').addEventListener('click', function () { goTo(index - 1); restart(); });

    // Touch swipe
    var startX = null;
    track.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var delta = e.changedTouches[0].clientX - startX;
      if (Math.abs(delta) > 45) goTo(index + (delta < 0 ? 1 : -1));
      startX = null;
      restart();
    }, { passive: true });

    goTo(0);
    restart();
  }

  /* ── Magnetic buttons + custom cursor (desktop only) ─── */
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (finePointer && !reduced) {
    $$('.magnetic').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var rect = el.getBoundingClientRect();
        var x = (e.clientX - rect.left - rect.width / 2) * 0.22;
        var y = (e.clientY - rect.top - rect.height / 2) * 0.3;
        el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });

    var dot = $('#cursor');
    var ring = $('#cursorRing');
    var mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    var ringPos = { x: mouse.x, y: mouse.y };

    document.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX; mouse.y = e.clientY;
      dot.style.opacity = ring.style.opacity = '1';
      dot.style.transform = 'translate3d(' + mouse.x + 'px,' + mouse.y + 'px,0)';
    }, { passive: true });

    (function loop() {
      ringPos.x += (mouse.x - ringPos.x) * 0.16;
      ringPos.y += (mouse.y - ringPos.y) * 0.16;
      ring.style.transform = 'translate3d(' + ringPos.x.toFixed(2) + 'px,' + ringPos.y.toFixed(2) + 'px,0)';
      requestAnimationFrame(loop);
    })();

    $$('a, button, .card, .gallery__item').forEach(function (el) {
      el.addEventListener('mouseenter', function () { ring.classList.add('is-hot'); });
      el.addEventListener('mouseleave', function () { ring.classList.remove('is-hot'); });
    });
  }

  /* ── Enquiry form → prefilled email ──────────────────── */
  var form = $('#enquiryForm');
  if (form) {
    var note = $('#formNote');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var name = (data.get('name') || '').trim();
      var email = (data.get('email') || '').trim();

      if (!name || !email) {
        note.textContent = 'Please add your name and email so we can reply.';
        note.className = 'form__note is-error';
        return;
      }

      var body = [
        'Name: ' + name,
        'Email: ' + email,
        'Phone: ' + (data.get('phone') || '—'),
        "Dancer's age: " + (data.get('age') || '—'),
        'Interested in: ' + (data.get('interest') || '—'),
        '',
        'Message:',
        (data.get('message') || '—')
      ].join('\n');

      window.location.href = 'mailto:Lauren.siddall198@hotmail.co.uk'
        + '?subject=' + encodeURIComponent('Class enquiry from ' + name)
        + '&body=' + encodeURIComponent(body);

      note.textContent = 'Opening your email app…';
      note.className = 'form__note is-ok';
    });
  }

  /* ── Footer year ─────────────────────────────────────── */
  var year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
