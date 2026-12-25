/* SRI CLINIC website
   - Theme: auto (system) / light / dark, persisted in localStorage.
     Runs in <head> so the correct theme applies before first paint.
   - Appointment form: opens WhatsApp with a prefilled request today.
     collectAppointment() returns a plain object with backend-ready field
     names, so a future Supabase insert can be added in submitAppointment()
     without changing the form. No keys or credentials live in this file. */
(function () {
  'use strict';

  var THEME_KEY = 'sri-clinic-theme';
  var root = document.documentElement;
  var media = window.matchMedia('(prefers-color-scheme: dark)');

  function storedMode() {
    try {
      var v = window.localStorage.getItem(THEME_KEY);
      return (v === 'light' || v === 'dark' || v === 'auto') ? v : 'auto';
    } catch (e) { return 'auto'; }
  }
  function applyTheme(mode) {
    var resolved = mode === 'auto' ? (media.matches ? 'dark' : 'light') : mode;
    root.setAttribute('data-theme-mode', mode);
    root.setAttribute('data-theme', resolved);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#06121f' : '#0b5fa5');
    document.querySelectorAll('[data-theme-choice]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-theme-choice') === mode));
    });
  }
  applyTheme(storedMode());
  if (media.addEventListener) {
    media.addEventListener('change', function () {
      if (storedMode() === 'auto') applyTheme('auto');
    });
  }

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(storedMode());

    /* Theme switcher */
    document.querySelectorAll('[data-theme-choice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-theme-choice');
        try { window.localStorage.setItem(THEME_KEY, mode); } catch (e) { /* private mode */ }
        applyTheme(mode);
      });
    });

    /* Header shadow + back-to-top */
    var header = document.getElementById('siteHeader');
    var toTop = document.getElementById('toTop');
    function onScroll() {
      var y = window.scrollY || 0;
      if (header) header.classList.toggle('scrolled', y > 12);
      if (toTop) toTop.classList.toggle('show', y > 640);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (toTop) toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });

    /* Mobile navigation */
    var toggle = document.getElementById('navToggle');
    var nav = document.getElementById('mainNav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      });
      nav.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }

    /* Scroll reveal with gentle stagger inside grids */
    document.querySelectorAll('.services-grid, .steps, .gallery').forEach(function (grid) {
      Array.prototype.forEach.call(grid.children, function (child, i) {
        child.style.setProperty('--i', i % 6);
      });
    });
    var revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && !reducedMotion) {
      var revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            revealIO.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      revealEls.forEach(function (el) { revealIO.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('in'); });
    }

    /* Animated counters */
    function animateCount(el) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      if (reducedMotion) { el.textContent = String(target); return; }
      var start = null, duration = 1300;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    }
    var counters = document.querySelectorAll('.count');
    if ('IntersectionObserver' in window) {
      var countIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { animateCount(entry.target); countIO.unobserve(entry.target); }
        });
      }, { threshold: 0.5 });
      counters.forEach(function (el) { countIO.observe(el); });
    } else {
      counters.forEach(animateCount);
    }

    /* Active nav link */
    var navLinks = nav ? nav.querySelectorAll('a[href^="#"]') : [];
    if ('IntersectionObserver' in window && navLinks.length) {
      var sectionIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            navLinks.forEach(function (link) {
              link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id);
            });
          }
        });
      }, { rootMargin: '-38% 0px -55% 0px' });
      ['about', 'services', 'gallery', 'faq', 'visit'].forEach(function (id) {
        var s = document.getElementById(id);
        if (s) sectionIO.observe(s);
      });
    }

    /* Hero card tilt (pointer devices only) */
    var heroCard = document.getElementById('heroCard');
    if (heroCard && !reducedMotion && window.matchMedia('(hover: hover)').matches) {
      var visual = heroCard.parentElement;
      visual.addEventListener('pointermove', function (e) {
        var r = visual.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        heroCard.style.transform = 'rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg)';
      });
      visual.addEventListener('pointerleave', function () { heroCard.style.transform = ''; });
    }

    /* Service card spotlight follows the pointer */
    document.querySelectorAll('.service').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      });
    });

    /* FAQ: one open at a time */
    var faqItems = document.querySelectorAll('.faq-list details');
    faqItems.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (item.open) {
          faqItems.forEach(function (other) { if (other !== item) other.open = false; });
        }
      });
    });

    /* Footer year */
    var year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());

    /* ---------- Appointment booking (WhatsApp now, backend-ready) ---------- */
    var form = document.getElementById('bookingForm');
    if (!form) return;
    var dateInput = document.getElementById('bkDate');
    if (dateInput) {
      var today = new Date();
      var iso = today.getFullYear() + '-' +
        String(today.getMonth() + 1).padStart(2, '0') + '-' +
        String(today.getDate()).padStart(2, '0');
      dateInput.min = iso;
      if (!dateInput.value) dateInput.value = iso;
    }

    function collectAppointment() {
      var data = new FormData(form);
      return {
        name: String(data.get('name') || '').trim(),
        phone: String(data.get('phone') || '').trim(),
        preferred_date: String(data.get('preferred_date') || ''),
        session: String(data.get('session') || 'Any session'),
        preferred_time: String(data.get('preferred_time') || ''),
        visit_reason: String(data.get('visit_reason') || 'General consultation'),
        notes: String(data.get('notes') || '').trim(),
        source: 'website'
      };
    }

    function prettyDate(isoDate) {
      var parts = isoDate.split('-');
      if (parts.length !== 3) return isoDate;
      var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }
    function prettyTime(t) {
      var parts = t.split(':');
      if (parts.length !== 2) return t;
      var h = Number(parts[0]), m = parts[1];
      var suffix = h >= 12 ? 'PM' : 'AM';
      var hour12 = h % 12 === 0 ? 12 : h % 12;
      return hour12 + ':' + m + ' ' + suffix;
    }

    function submitAppointment(appt) {
      /* Future: insert `appt` into Supabase here, then still open WhatsApp
         (or show an on-page confirmation once online booking is live). */
      var lines = [
        'Hello SRI CLINIC, I would like to book an appointment.',
        '',
        'Name: ' + appt.name,
        'Mobile: ' + appt.phone,
        'Preferred date: ' + prettyDate(appt.preferred_date),
        'Preferred session: ' + appt.session
      ];
      if (appt.preferred_time) lines.push('Preferred time: ' + prettyTime(appt.preferred_time));
      lines.push('Reason for visit: ' + appt.visit_reason);
      if (appt.notes) lines.push('Notes: ' + appt.notes);
      lines.push('', 'Please confirm my appointment. Thank you.');
      var url = 'https://wa.me/918667281054?text=' + encodeURIComponent(lines.join('\n'));
      window.open(url, '_blank', 'noopener');
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var appt = collectAppointment();
      var errorBox = document.getElementById('formError');
      var nameInput = document.getElementById('bkName');
      var phoneInput = document.getElementById('bkPhone');
      var digits = appt.phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
      var problems = [];
      nameInput.classList.toggle('invalid', !appt.name);
      phoneInput.classList.toggle('invalid', digits.length !== 10);
      if (dateInput) dateInput.classList.toggle('invalid', !appt.preferred_date);
      if (!appt.name) problems.push('please enter the patient name');
      if (digits.length !== 10) problems.push('please enter a valid 10-digit mobile number');
      if (!appt.preferred_date) problems.push('please choose a preferred date');
      if (problems.length) {
        if (errorBox) {
          errorBox.textContent = 'Almost there — ' + problems.join(', ') + '.';
          errorBox.hidden = false;
        }
        var firstInvalid = form.querySelector('.invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      if (errorBox) errorBox.hidden = true;
      appt.phone = digits;
      submitAppointment(appt);
    });

    form.querySelectorAll('input, select, textarea').forEach(function (field) {
      field.addEventListener('input', function () { field.classList.remove('invalid'); });
    });
  });
})();
