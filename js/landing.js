/* سلوك الصفحة التعريفية (landing). لا يكتب أي شيء في بيانات المستخدم ما دامت الصفحة معروضة فقط؛
   التطبيق نفسه لا يبدأ (boot.js و cloud.js) إلا عند الضغط على أحد أزرار الدخول أو عند فتح رابط داخلي. */
(function () {
    'use strict';
    var d = document.documentElement;
    var root = document.getElementById('landing');
    if (!root) return;
    var STATE_KEY = 'zad_al_imam_v4_10juz';
    var THEME_KEY = 'zad_landing_theme';
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    root.classList.add('ld-js');
    // لا نعرّف بالاستماع إن كان معطّلاً (ZAD_FEATURES.audio في version.js)
    if (!(window.ZAD_FEATURES && window.ZAD_FEATURES.audio)) root.querySelectorAll('[data-ld-audio]').forEach(function (el) { el.hidden = true; });

    function hashSeg() { return (location.hash || '').replace(/^#/, '').split('/')[0].toLowerCase(); }
    function mode() { return d.getAttribute('data-mode'); }
    function hasStoredState() { try { return !!localStorage.getItem(STATE_KEY); } catch (e) { return false; } }

    /* ---------- الدخول إلى التطبيق ---------- */
    function enterApp(page, opts) {
        opts = opts || {};
        if (!location.hash || location.hash === '#') {
            // نثبّت مدخل الصفحة التعريفية كـ #welcome حتى يعود زر «رجوع» إليها
            try { history.replaceState(null, '', location.pathname + location.search + '#welcome'); } catch (e) {}
        }
        if (!opts.intro) window.__zadSkipOnboarding = true;
        // نقل وضع الإضاءة المختار في الصفحة التعريفية إلى التطبيق (في الذاكرة فقط)
        try { if (typeof state !== 'undefined') state.darkMode = d.classList.contains('dark'); } catch (e) {}
        d.setAttribute('data-mode', 'app');
        location.hash = '#' + (page || 'today');
        window.scrollTo(0, 0);
        window.dispatchEvent(new Event('zad:enter'));
        if (document.readyState === 'complete' && window.__zadStartApp) window.__zadStartApp();
        if (opts.open) {
            setTimeout(function () {
                try {
                    if (opts.open === 'privacy' && typeof openPrivacyInfo === 'function') openPrivacyInfo();
                    else if (opts.open === 'suggest' && typeof openSuggestionModal === 'function') openSuggestionModal();
                } catch (e) {}
            }, 120);
        }
    }

    function showLanding() {
        d.setAttribute('data-mode', 'landing');
        window.scrollTo(0, 0);
        closeMenu();
    }

    window.addEventListener('hashchange', function () {
        var h = hashSeg();
        if (h === 'welcome') { if (mode() !== 'landing') showLanding(); return; }
        if (mode() === 'landing' && h) {
            // رابط داخلي للتطبيق (من «تقدّم» أو إدخال يدوي) أثناء عرض الصفحة التعريفية
            window.__zadSkipOnboarding = true;
            d.setAttribute('data-mode', 'app');
            window.dispatchEvent(new Event('zad:enter'));
            if (document.readyState === 'complete' && window.__zadStartApp) window.__zadStartApp();
        }
    });
    window.addEventListener('pageshow', function (e) {
        if (e.persisted && hashSeg() === 'welcome' && mode() !== 'landing') showLanding();
    });

    /* ---------- التنقل داخل الصفحة (لا يغيّر الـ hash فلا يُفعّل مسارات التطبيق) ---------- */
    function scrollToSection(key) {
        var el = document.getElementById('ld-' + key);
        if (!el) return;
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        if (key !== 'top') { el.setAttribute('tabindex', '-1'); try { el.focus({ preventScroll: true }); } catch (e) {} }
    }

    var menuBtn = document.getElementById('ld-menu-btn');
    var menu = document.getElementById('ld-menu');
    function closeMenu() {
        if (!menu || menu.hidden) return;
        menu.hidden = true;
        if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    }
    if (menuBtn) {
        menuBtn.addEventListener('click', function () {
            var open = menu.hidden;
            menu.hidden = !open;
            menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
    }
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mode() === 'landing') { closeMenu(); if (menuBtn) menuBtn.focus(); } });
    document.addEventListener('click', function (e) {
        if (mode() !== 'landing' || !menu || menu.hidden) return;
        if (!e.target.closest('#ld-menu') && !e.target.closest('#ld-menu-btn')) closeMenu();
    });

    root.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('a,button') : null;
        if (!t || !root.contains(t)) return;
        var sc = t.getAttribute('data-ld-scroll');
        if (sc) { e.preventDefault(); closeMenu(); scrollToSection(sc); return; }
        var go = t.getAttribute('data-ld-go');
        if (go) {
            e.preventDefault();
            enterApp(go, { intro: t.hasAttribute('data-ld-intro'), open: t.getAttribute('data-ld-open') });
            return;
        }
        if (t.hasAttribute('data-ld-theme')) { toggleTheme(); }
    });

    /* ---------- الوضع الليلي ---------- */
    function syncThemeButtons() {
        var on = d.classList.contains('dark');
        root.querySelectorAll('[data-ld-theme]').forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        var m = document.querySelector('meta[name="theme-color"]');
        if (m) m.setAttribute('content', on ? '#04140F' : '#059669');
    }
    function toggleTheme() {
        var on = !d.classList.contains('dark');
        d.classList.toggle('dark', on);
        try {
            if (hasStoredState() && typeof state !== 'undefined' && typeof saveState === 'function') { state.darkMode = on; saveState(); }
            else localStorage.setItem(THEME_KEY, on ? 'dark' : 'light');
        } catch (e) {}
        syncThemeButtons();
    }
    syncThemeButtons();

    /* ---------- مستخدم سابق: زرّا الدخول الرئيسيان يصبحان «العودة إلى التطبيق» (النص فقط؛ الوجهة والسلوك كما هما) ---------- */
    if (hasStoredState()) {
        var hdrGo = root.querySelector('#ld-header [data-ld-go="today"]');
        if (hdrGo) hdrGo.textContent = 'العودة إلى التطبيق';
        var heroGo = root.querySelector('.ld-cta-row [data-ld-go="today"] span');
        if (heroGo) heroGo.textContent = 'العودة إلى التطبيق';
    }

    /* ---------- الشريط العلوي ---------- */
    var header = document.getElementById('ld-header');
    function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- الظهور التدريجي ---------- */
    var items = root.querySelectorAll('.ld-reveal');
    if ('IntersectionObserver' in window && !reduce) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
        items.forEach(function (el) { io.observe(el); });
    } else {
        items.forEach(function (el) { el.classList.add('is-in'); });
    }

    /* ---------- معرض اللقطات ---------- */
    var track = root.querySelector('.ld-tour-track');
    function stepTour(dir) {
        if (!track) return;
        var shot = track.querySelector('.ld-shot');
        var w = shot ? shot.getBoundingClientRect().width + 20 : 270;
        // اتجاه RTL: التالي = يسارًا (قيمة سالبة)
        track.scrollBy({ left: -dir * w, behavior: reduce ? 'auto' : 'smooth' });
    }
    var nx = root.querySelector('[data-ld-tour-next]'), pv = root.querySelector('[data-ld-tour-prev]');
    if (nx) nx.addEventListener('click', function () { stepTour(1); });
    if (pv) pv.addEventListener('click', function () { stepTour(-1); });

    /* ---------- رقم الإصدار من مصدره الحقيقي (version.js) ---------- */
    var v = window.ZAD_VERSION && window.ZAD_VERSION.app;
    if (v) root.querySelectorAll('[data-ld-version]').forEach(function (el) { el.textContent = ' — الإصدار ' + v; });

    window.openLanding = function () { location.hash = '#welcome'; };
})();
