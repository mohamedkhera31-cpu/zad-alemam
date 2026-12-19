/* البحث في المحتوى العام. يعمل محلياً بالكامل، ويُحمَّل عند أول فتح فقط.
   تجاهل التشكيل للمطابقة فقط؛ العرض بالنص الأصلي. لا تُفهرس الملاحظات الشخصية ولا دفتر التثبيت. */
(function () {
    'use strict';
    const LIMIT = 12;
    let index = null;

    function normalize(s) {
        return String(s || '')
            .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
            .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
            .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
            .replace(/\s+/g, ' ').trim().toLowerCase();
    }

    function build(quran) {
        const groups = [];
        const add = (type) => { const g = { type, items: [] }; groups.push(g); return (title, sub, go, extra) => g.items.push({ title, sub, go, key: normalize(title + ' ' + (extra || '')) }); };
        const surah = add('أسماء السور');
        const section = add('مقاطع التفسير');
        const word = add('غريب الكلمات');
        const khutbah = add('الخواطر');
        const quiz = add('أسئلة المسابقات');
        const ethic = add('أخلاق الإمام');
        const card = add('بطاقات التأهيل');
        quran.surahNames.forEach((name, i) => {
            const s = i + 1;
            const juz = quran.juz.findIndex((parts) => parts.some((p) => p[0] === s)) + 1;
            surah('سورة ' + name, 'تبدأ في الليلة ' + juz, ['night', juz, 'tafsir']);
        });
        for (let n = 1; n <= 30; n++) {
            const d = NIGHTS_DATA[n];
            if (d) {
                (d.tafsirSections || []).forEach((s, i) => section(s.range + ' — ' + s.topic, 'الليلة ' + n, ['night', n, 'sec-' + i]));
                (d.rareWords || []).forEach((w) => word(w.word + ': ' + w.meaning, 'الليلة ' + n, ['night', n, 'rare']));
                if (d.khutbah) khutbah(d.khutbah.title, 'الليلة ' + n, ['night', n, 'khutbah'], [d.khutbah.ayah].concat(d.khutbah.fullPoints || [], d.khutbah.shortPoints || []).join(' '));
                (d.quiz || []).forEach((q) => quiz(q.q, 'الليلة ' + n, ['night', n, 'quiz']));
            }
            const e = IMAM_ETHICS_30[n];
            if (e) ethic(e.title, 'الليلة ' + n, ['night', n, 'ethic'], e.meaning + ' ' + e.quote);
        }
        ACADEMY_DATA.forEach((t) => t.cards.forEach((c) => card(c.title, t.title, ['card', c.id], c.summary + ' ' + JSON.stringify(c.sections || []))));
        return groups;
    }

    async function ensureIndex() {
        if (index) return true;
        const [ok1, ok2, quran] = await Promise.all([
            ensureRamadanModule(), ensureEmbeddedNights(),
            fetch('./data/audio/juz-boundaries.json').then((r) => (r.ok ? r.json() : null)).catch(() => null)
        ]);
        if (!ok1 || !ok2 || !quran) return false;
        index = build(quran);
        return true;
    }

    function results(query) {
        const q = normalize(query);
        if (q.length < 2) return [];
        const words = q.split(' ');
        return index.map((g) => ({ type: g.type, items: g.items.filter((it) => words.every((w) => it.key.includes(w))) })).filter((g) => g.items.length);
    }

    function render(query) {
        const host = document.getElementById('search-results');
        if (!host) return;
        if (normalize(query).length < 2) { host.innerHTML = '<p class="text-sm text-slate-500">اكتب حرفين على الأقل.</p>'; return; }
        const found = results(query);
        if (!found.length) { host.innerHTML = '<p class="text-sm text-slate-500">لا نتائج.</p>'; return; }
        host.innerHTML = found.map((g) => `<section class="space-y-1.5">
            <h4 class="font-extrabold text-sm text-brand-700 dark:text-brand-200">${g.type} (${g.items.length})</h4>
            ${g.items.slice(0, LIMIT).map((it) => `<button type="button" data-go="${it.go.join('|')}" class="w-full text-start p-2.5 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft">
                <span class="block text-sm font-bold">${esc(it.title)}</span><span class="block text-xs text-slate-500">${esc(it.sub)}</span></button>`).join('')}
            ${g.items.length > LIMIT ? `<p class="text-xs text-slate-500">و${g.items.length - LIMIT} نتائج أخرى؛ حدّد البحث أكثر.</p>` : ''}</section>`).join('');
        host.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(b.dataset.go.split('|')); });
    }

    function go(target) {
        closeInfoDialog();
        const hash = target[0] === 'card' ? 'academy/card/' + target[1] : 'ramadan/night/' + target[1] + '/' + target[2];
        if (location.hash === '#' + hash) applyRoute(); else location.hash = hash;
    }

    let lastQuery = '';
    function openSearch() {
        openInfoDialog('البحث', `<input id="search-input" type="search" autocomplete="off" aria-label="ابحث في المحتوى" placeholder="سورة، موضوع، كلمة، خاطرة…" class="w-full px-3 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft">
            <div id="search-results" class="space-y-4" aria-live="polite"><p class="text-sm text-slate-500">جارٍ تجهيز البحث…</p></div>`);
        const input = document.getElementById('search-input');
        input.value = lastQuery;
        input.focus();
        input.addEventListener('input', () => { lastQuery = input.value; if (index) render(input.value); });
        ensureIndex().then((ok) => {
            if (ok) { render(input.value); return; }
            const host = document.getElementById('search-results');
            if (host) host.innerHTML = '<p class="text-sm text-rose-600" role="alert">تعذّر تجهيز البحث. تحقق من الاتصال ثم أعد المحاولة.</p>';
        });
    }

    window.zadSearch = { open: openSearch, results: (q) => results(q), ready: ensureIndex };
})();
