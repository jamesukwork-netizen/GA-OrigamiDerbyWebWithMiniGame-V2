/* ==========================================================================
   ORIGAMI DERBY — Vanilla JavaScript Core + Trilingual Engine
   - EN / 繁體中文 / 日本語 Live Language Switching (localStorage persisted)
   - Progressive Scroll Reveals (IntersectionObserver)
   - Sticky Glass Header, Scroll Progress Hairline & Active Section Spy
   - Responsive Mobile Drawer Navigation (Touch & Keyboard Safe)
   - Signature Dish Category Filter & Localized Lightbox Modal
   - Interactive Oshinagaki Menu Tabs (ARIA + Keyboard Arrow Support)
   - Live Derby UK (Europe/London) Opening Hours Status Indicator
   ========================================================================== */

(function () {
  'use strict';

  // Enable progressive reveal styles only when JS executes
  document.documentElement.classList.add('js-ready');

  /* ---------- 0. Trilingual I18N Engine (EN · 繁中 · 日本語) ---------- */
  const SUPPORTED_LANGS = ['en', 'zh-Hant', 'ja'];
  const STORAGE_KEY = 'origami_derby_lang';

  function getSavedLang() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED_LANGS.indexOf(saved) !== -1) return saved;
    } catch (err) {
      // Ignore storage restrictions in private browsing
    }
    return 'en';
  }

  let currentLang = getSavedLang();
  window.ORIGAMI_LANG = currentLang;

  function getDict(lang) {
    const all = window.ORIGAMI_I18N || {};
    return all[lang] || all.en || {};
  }

  const langButtons = Array.from(document.querySelectorAll('.lang-btn[data-lang]'));

  function applyLanguage(lang, persist) {
    if (SUPPORTED_LANGS.indexOf(lang) === -1) lang = 'en';
    currentLang = lang;
    window.ORIGAMI_LANG = lang;

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, lang);
      } catch (err) {}
    }

    const dict = getDict(lang);

    // Update <html lang> & <title>
    document.documentElement.setAttribute('lang', lang === 'en' ? 'en-GB' : lang);
    if (dict.metaTitle) {
      document.title = dict.metaTitle;
    }

    // Update active state on all language switcher buttons
    langButtons.forEach(function (btn) {
      const active = btn.getAttribute('data-lang') === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // Apply plain text translations
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      const key = el.getAttribute('data-i18n');
      if (dict[key] !== undefined) {
        el.textContent = dict[key];
      }
    });

    // Apply rich HTML translations (for italic <em> / <strong> emphasis in headings & prose)
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      const key = el.getAttribute('data-i18n-html');
      if (dict[key] !== undefined) {
        el.innerHTML = dict[key];
      }
    });

    // Apply Signature Dish card translations
    if (dict.dishes) {
      document.querySelectorAll('.dish-card[data-dish-key]').forEach(function (card) {
        const dKey = card.getAttribute('data-dish-key');
        const d = dict.dishes[dKey];
        if (!d) return;
        const tagEl = card.querySelector('.dish-card__tag');
        const titleEl = card.querySelector('.dish-card__title');
        const descEl = card.querySelector('.dish-card__desc');
        if (tagEl) tagEl.textContent = d.tag;
        if (titleEl) titleEl.textContent = d.title;
        if (descEl) descEl.textContent = d.shortDesc;
      });
    }

    // Refresh Lightbox if currently open
    if (typeof refreshOpenLightbox === 'function') {
      refreshOpenLightbox();
    }

    // Refresh Live UK Opening Hours badge in chosen language
    updateDerbyHoursStatus();

    // Refresh Mini-Game UI in chosen language
    if (typeof window.ORIGAMI_GAME_REFRESH_LANG === 'function') {
      window.ORIGAMI_GAME_REFRESH_LANG();
    }
  }

  langButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const targetLang = btn.getAttribute('data-lang');
      if (targetLang && targetLang !== currentLang) {
        applyLanguage(targetLang, true);
      }
    });
  });

  /* ---------- 1. Header Scroll State & Progress Hairline ---------- */
  const header = document.getElementById('siteHeader');
  const progressBar = document.getElementById('scrollProgressBar');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = navLinks
    .map(function (link) { return document.querySelector(link.getAttribute('href')); })
    .filter(Boolean);

  let ticking = false;

  function updateOnScroll() {
    const scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;

    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 28);
    }

    if (progressBar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }

    // Active nav highlight (snappy threshold + bottom-of-page guard for Visit)
    let currentId = '';
    const viewportTrigger = Math.max(160, Math.round(window.innerHeight * 0.28));
    const atBottom = window.innerHeight + scrollY >= document.documentElement.scrollHeight - 40;
    if (atBottom && sections.length) {
      currentId = '#' + sections[sections.length - 1].id;
    } else {
      for (let i = 0; i < sections.length; i++) {
        const sec = sections[i];
        if (scrollY + viewportTrigger >= sec.offsetTop) {
          currentId = '#' + sec.id;
        }
      }
    }
    navLinks.forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('href') === currentId);
    });

    ticking = false;
  }

  window.addEventListener(
    'scroll',
    function () {
      if (!ticking) {
        window.requestAnimationFrame(updateOnScroll);
        ticking = true;
      }
    },
    { passive: true }
  );
  updateOnScroll();

  /* ---------- 2. Mobile Drawer Navigation ---------- */
  const navToggle = document.getElementById('navToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const drawerLinks = mobileDrawer ? mobileDrawer.querySelectorAll('a') : [];

  function setDrawerOpen(isOpen) {
    if (!navToggle || !mobileDrawer) return;
    navToggle.classList.toggle('is-open', isOpen);
    mobileDrawer.classList.toggle('is-open', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
    document.body.classList.toggle('no-scroll', isOpen);
  }

  if (navToggle && mobileDrawer) {
    navToggle.addEventListener('click', function () {
      const open = !mobileDrawer.classList.contains('is-open');
      setDrawerOpen(open);
    });

    drawerLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setDrawerOpen(false);
      });
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1140 && mobileDrawer.classList.contains('is-open')) {
        setDrawerOpen(false);
      }
    });
  }

  /* ---------- 3. Scroll-Triggered Reveal Animations ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add('is-visible');
    });
  }

  /* ---------- 4. Signature Dishes Filter ---------- */
  const filterButtons = Array.from(document.querySelectorAll('.filter-pill'));
  const dishCards = Array.from(document.querySelectorAll('.dish-card'));

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const target = btn.getAttribute('data-filter');

      filterButtons.forEach(function (b) {
        b.classList.toggle('is-active', b === btn);
      });

      dishCards.forEach(function (card) {
        const cat = card.getAttribute('data-category');
        const show = target === 'all' || cat === target;
        card.classList.toggle('is-hidden', !show);
        if (show) {
          card.classList.add('is-visible');
        }
      });
    });
  });

  /* ---------- 5. Accessible Localized Dish Detail Lightbox ---------- */
  const lightbox = document.getElementById('dishLightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTag = document.getElementById('lightboxTag');
  const lightboxJp = document.getElementById('lightboxJp');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxDesc = document.getElementById('lightboxDesc');
  const lightboxDetail = document.getElementById('lightboxDetail');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  let activeDishIndex = 0;
  let activeDishCard = null;
  let lastFocusedEl = null;

  function getVisibleDishes() {
    return dishCards.filter(function (c) {
      return !c.classList.contains('is-hidden');
    });
  }

  function populateLightbox(card) {
    if (!card || !lightbox) return;
    activeDishCard = card;
    const dict = getDict(currentLang);
    const dKey = card.getAttribute('data-dish-key');
    const localized = dict.dishes && dKey ? dict.dishes[dKey] : null;

    lightboxImg.src = card.getAttribute('data-image') || '';
    lightboxImg.alt = (localized && localized.fullTitle) || card.getAttribute('data-title') || '';
    lightboxTag.textContent = (localized && localized.tag) || card.getAttribute('data-tag') || '';
    lightboxJp.textContent = card.getAttribute('data-jp') || '';
    lightboxTitle.textContent = (localized && localized.fullTitle) || card.getAttribute('data-title') || '';
    lightboxDesc.textContent = (localized && localized.desc) || card.getAttribute('data-desc') || '';
    lightboxDetail.textContent = (localized && localized.detail) || card.getAttribute('data-detail') || '';
  }

  function refreshOpenLightbox() {
    if (lightbox && lightbox.classList.contains('is-open') && activeDishCard) {
      populateLightbox(activeDishCard);
    }
  }

  function openLightbox(card) {
    if (!lightbox) return;
    const visible = getVisibleDishes();
    activeDishIndex = Math.max(0, visible.indexOf(card));
    lastFocusedEl = document.activeElement;
    populateLightbox(card);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  function stepLightbox(delta) {
    const visible = getVisibleDishes();
    if (!visible.length) return;
    activeDishIndex = (activeDishIndex + delta + visible.length) % visible.length;
    populateLightbox(visible[activeDishIndex]);
  }

  dishCards.forEach(function (card) {
    card.addEventListener('click', function () {
      openLightbox(card);
    });
  });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener('click', function () { stepLightbox(-1); });
  if (lightboxNext) lightboxNext.addEventListener('click', function () { stepLightbox(1); });

  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (lightbox && lightbox.classList.contains('is-open')) {
        closeLightbox();
      } else if (mobileDrawer && mobileDrawer.classList.contains('is-open')) {
        setDrawerOpen(false);
      }
    } else if (lightbox && lightbox.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    }
  });

  /* ---------- 6. Interactive Menu Tabs (ARIA + Keyboard) ---------- */
  const menuTabs = Array.from(document.querySelectorAll('.menu-tab'));
  const menuPanels = Array.from(document.querySelectorAll('.menu-panel'));

  function activateTab(tab) {
    const targetId = tab.getAttribute('data-tab');
    menuTabs.forEach(function (t) {
      const selected = t === tab;
      t.classList.toggle('is-active', selected);
      t.setAttribute('aria-selected', String(selected));
      t.setAttribute('tabindex', selected ? '0' : '-1');
    });
    menuPanels.forEach(function (panel) {
      panel.classList.toggle('is-active', panel.id === targetId);
    });
  }

  menuTabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () {
      activateTab(tab);
    });
    tab.addEventListener('keydown', function (e) {
      let nextIdx = null;
      if (e.key === 'ArrowRight') nextIdx = (index + 1) % menuTabs.length;
      if (e.key === 'ArrowLeft') nextIdx = (index - 1 + menuTabs.length) % menuTabs.length;
      if (nextIdx !== null) {
        e.preventDefault();
        menuTabs[nextIdx].focus();
        activateTab(menuTabs[nextIdx]);
      }
    });
  });

  /* ---------- 7. Live Derby (UK Europe/London) Opening Hours Status ---------- */
  function updateDerbyHoursStatus() {
    const dict = getDict(currentLang);
    const schedule = {
      0: [{ open: 12 * 60, close: 15 * 60 }],
      1: [],
      2: [{ open: 17 * 60 + 30, close: 21 * 60 }],
      3: [{ open: 17 * 60 + 30, close: 21 * 60 }],
      4: [{ open: 17 * 60 + 30, close: 21 * 60 }],
      5: [{ open: 12 * 60, close: 14 * 60 + 30 }, { open: 17 * 60 + 30, close: 21 * 60 + 30 }],
      6: [{ open: 12 * 60, close: 21 * 60 + 30 }]
    };

    const enDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const localizedDays = dict.dayShort || enDays;
    let ukDay = new Date().getDay();
    let ukMins = new Date().getHours() * 60 + new Date().getMinutes();

    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/London',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(new Date());

      const map = {};
      parts.forEach(function (p) { map[p.type] = p.value; });
      const idx = enDays.indexOf(map.weekday);
      if (idx >= 0) ukDay = idx;
      const h = parseInt(map.hour, 10);
      const m = parseInt(map.minute, 10);
      if (!isNaN(h) && !isNaN(m)) ukMins = (h === 24 ? 0 : h) * 60 + m;
    } catch (err) {}

    // Highlight today's row in Opening Hours list
    document.querySelectorAll('.hours-row[data-day]').forEach(function (row) {
      row.classList.toggle('is-today', parseInt(row.getAttribute('data-day'), 10) === ukDay);
    });

    function fmtTime(totalMins) {
      const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
      const mm = String(totalMins % 60).padStart(2, '0');
      return hh + ':' + mm;
    }

    const todaySlots = schedule[ukDay] || [];
    let isOpen = false;
    let statusLabel = '';

    for (let i = 0; i < todaySlots.length; i++) {
      const s = todaySlots[i];
      if (ukMins >= s.open && ukMins < s.close) {
        isOpen = true;
        statusLabel = (dict.statusOpenUntil || 'Open Now · Until {time}').replace('{time}', fmtTime(s.close));
        break;
      }
      if (ukMins < s.open) {
        statusLabel = (dict.statusOpensToday || 'Opens Today at {time}').replace('{time}', fmtTime(s.open));
        break;
      }
    }

    if (!isOpen && !statusLabel) {
      for (let d = 1; d <= 7; d++) {
        const nextDay = (ukDay + d) % 7;
        const nextSlots = schedule[nextDay];
        if (nextSlots && nextSlots.length) {
          const dayLabel = d === 1 ? (dict.dayTomorrow || 'Tomorrow') : localizedDays[nextDay];
          statusLabel = (dict.statusClosedNext || 'Closed · Opens {day} {time}')
            .replace('{day}', dayLabel)
            .replace('{time}', fmtTime(nextSlots[0].open));
          break;
        }
      }
    }

    const badge = document.getElementById('liveHoursBadge');
    const textEl = document.getElementById('liveHoursText');
    const mobileBadge = document.getElementById('mobileHoursBadge');

    if (badge && textEl) {
      badge.classList.toggle('is-open', isOpen);
      badge.classList.toggle('is-closed', !isOpen);
      textEl.textContent = statusLabel;
    }
    if (mobileBadge) {
      mobileBadge.textContent = statusLabel;
    }
  }

  /* ---------- 8. Dynamic Copyright Year & Initial Language Apply ---------- */
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  applyLanguage(currentLang, false);
})();
