/* واجهة التلاوة: مشغّل الليلة، المشغّل المصغّر، أزرار المقاطع ودفتر التثبيت، وإعدادات الاستماع. */
(function () {
    'use strict';
    const D = window.ZadAudioData;
    const A = window.ZadAudio;

    let readyPromise = null, list = [];
    let openNight = 0;          // الليلة التي فتح المستخدم مشغّلها
    let optionsOpen = false;
    let miniSticky = false;     // أُوقف من المشغّل المصغّر: يبقى ظاهراً ليُستأنف
    let hostVisible = false, observer = null;

    function init() {
        if (readyPromise) return readyPromise;
        const get = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
        readyPromise = Promise.all([get('./data/audio/juz-boundaries.json'), get('./data/audio/reciters.json')]).then(([j, c]) => {
            D.init(j, c);
            list = D.recordings();
            if (list.length) { wire(); A.state.rec = selected(); }
            return list.length > 0;
        }).catch(() => { readyPromise = null; return false; });
        return readyPromise;
    }

    function selected() {
        return list.find((r) => r.id === A.prefs.rec) || list.find((r) => r.id === D.defaultRecordingId()) || list[0];
    }
    const currentRec = () => (A.state.session && A.state.rec) || selected();

    const svg = (p, fill) => `<svg class="za-ico" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
    const ICON = {
        headphones: svg('<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-7h3zM3 19a2 2 0 0 0 2 2h1v-7H3z"/>'),
        play: svg('<path d="M7 4.5v15l12-7.5z"/>', true),
        pause: svg('<path d="M7 5h3v14H7zM14 5h3v14h-3z"/>', true),
        // في الواجهة العربية: «السابقة» نحو اليمين و«التالية» نحو اليسار
        prev: svg('<path d="M5 6v12l9-6z"/><path d="M19 6v12"/>'),
        next: svg('<path d="M19 6v12l-9-6z"/><path d="M5 6v12"/>'),
        replay: svg('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>'),
        repeat: svg('<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>'),
        close: svg('<path d="M6 6l12 12M18 6L6 18"/>')
    };

    function btn(action, icon, label, extra, text) {
        return `<button type="button" data-za="${action}" aria-label="${esc(label)}" title="${esc(label)}" ${extra || ''}>${icon}${text ? '<span>' + esc(text) + '</span>' : ''}</button>`;
    }
    function repeatOptions(value) {
        return [[1, 'مرة واحدة'], [3, '3 مرات'], [5, '5 مرات'], [10, '10 مرات'], [0, 'مستمر حتى الإيقاف']]
            .map(([v, l]) => `<option value="${v}" ${Number(value) === v ? 'selected' : ''}>${l}</option>`).join('');
    }
    function gapOptions(value) {
        return [[0, 'بلا انتظار'], [3, '3 ثوانٍ'], [5, '5 ثوانٍ'], [10, '10 ثوانٍ']]
            .map(([v, l]) => `<option value="${v}" ${Number(value) === v ? 'selected' : ''}>${l}</option>`).join('');
    }
    function recOptions(value) {
        return list.map((r) => `<option value="${r.id}" ${value === r.id ? 'selected' : ''}>${esc(D.reciterName(r))} — ${esc(r.title)}${r.type === 'surah' && !r.timings ? ' (سور كاملة فقط)' : ''}</option>`).join('');
    }

    function unitLabel(u) {
        if (!u) return '';
        if (u.whole) return 'سورة ' + D.surahName(u.s) + ' (كاملة)';
        return 'سورة ' + D.surahName(u.s) + '، ' + (u.a === 0 ? 'البسملة' : 'الآية ' + u.a);
    }
    const currentUnit = () => A.state.session && A.state.session.units[A.state.i];

    function statusText() {
        const s = A.state;
        if (s.error) return s.error;
        if (s.status === 'loading') return 'جارٍ التحميل…';
        if (s.status === 'gap') return 'وقفة قبل التكرار — سمّع الآن';
        if (s.buffering) return 'الاتصال بطيء، جارٍ تحميل التلاوة…';
        if (s.status === 'ended') return 'انتهى المقطع.';
        if (s.status === 'paused') return 'متوقف مؤقتاً';
        return '';
    }
    const playing = () => A.isActive();
    const playIcon = () => (playing() ? ICON.pause : ICON.play);
    const playLabel = () => (playing() ? 'إيقاف مؤقت' : 'تشغيل');
    function repeatText() {
        const r = A.state.repeat;
        if (r.mode === 'none') return '';
        return (r.mode === 'ayah' ? 'تكرار الآية' : 'تكرار المقطع') + ': ' + (r.count === 0 ? 'مستمر' : (Math.min(r.done + 1, r.count) + ' من ' + r.count));
    }

    /* ---------- مشغّل الليلة ---------- */
    const nightSession = (n) => {
        const s = A.state.session;
        return s && s.context.night === n ? s : null;
    };

    function renderNight() {
        const host = document.getElementById('night-audio');
        if (!host) return;
        const n = Number(host.dataset.night);
        const session = nightSession(n);
        const expanded = !!session || openNight === n;
        const last = A.last && A.last.night === n && !session ? A.last : null;
        const resume = last ? `<div class="za-resume">
                <p>متابعة الاستماع من سورة ${esc(D.surahName(last.s))}${last.a ? '، الآية ' + last.a : ''}</p>
                <div class="za-row"><button type="button" data-za="resume-last" class="za-primary">متابعة الاستماع</button><button type="button" data-za="night-play" class="za-secondary">البدء من أول الورد</button></div>
            </div>` : '';
        if (!expanded) {
            host.innerHTML = `<div class="za-card">
                <div class="za-compact">
                    <button type="button" data-za="open" class="za-title" aria-expanded="false">${ICON.headphones}<span>استمع إلى ورد الليلة</span></button>
                    ${btn('night-play', ICON.play, 'تشغيل ورد الليلة', 'class="za-round"')}
                </div>${resume}</div>`;
            return;
        }
        const rec = currentRec();
        const u = session ? currentUnit() : null;
        const segments = D.juzSegments(n);
        const countable = session ? session.units.filter((x) => x.a !== 0 || x.whole) : [];
        const pos = session && u ? countable.filter((x) => session.units.indexOf(x) <= A.state.i).length : 0;
        const title = session && session.context.kind !== 'night' ? session.context.label : 'ورد الليلة ' + n;
        const juzRanges = QURAN_JUZ[n - 1];
        const lastSeg = segments[segments.length - 1];
        const from = quranPicker({ surahId: 'za-from-s', ayahId: 'za-from-a', ranges: juzRanges, surah: segments[0].s });
        const to = quranPicker({ surahId: 'za-to-s', ayahId: 'za-to-a', ranges: juzRanges, surah: lastSeg.s, edge: 'end' });
        paintPlayer(host, n, `<section class="za-card" aria-label="مشغل التلاوة">
            <div class="za-compact">
                <span class="za-title">${ICON.headphones}<span>${esc(title)}</span></span>
                ${btn('close', ICON.close, 'إغلاق المشغل', 'class="za-icon"')}
            </div>
            <p class="za-reciter"><strong>${esc(D.reciterName(rec))}</strong><span>${esc([rec.rewaya, D.maddLabel(rec)].filter(Boolean).join(' · '))}</span></p>
            <p class="za-now">${u ? esc(unitLabel(u)) : esc(D.describeSegments(segments))} <span>· الجزء ${n}</span></p>
            ${session && countable.length ? `<div class="za-progress"><progress max="${countable.length}" value="${pos}" aria-label="التقدم في المقطع"></progress><span>${pos} من ${countable.length}</span></div>
            <p class="za-time" data-za-time></p>` : ''}
            <div class="za-transport">
                ${btn('prev', ICON.prev, 'الآية السابقة', 'class="za-icon" ' + (session ? '' : 'disabled'))}
                ${btn(session ? 'toggle' : 'night-play', playIcon(), playLabel(), 'class="za-round za-big"')}
                ${btn('next', ICON.next, 'الآية التالية', 'class="za-icon" ' + (session ? '' : 'disabled'))}
            </div>
            <div class="za-row za-center">
                ${btn('replay', ICON.replay, 'إعادة الآية الحالية', 'class="za-chip" ' + (session ? '' : 'disabled'), 'إعادة الآية')}
                ${btn('repeat-range', ICON.repeat, 'تكرار المقطع', `class="za-chip" aria-pressed="${A.state.repeat.mode === 'range'}" ` + (session ? '' : 'disabled'), 'تكرار المقطع')}
            </div>
            <p class="za-status" role="status">${esc([statusText(), repeatText()].filter(Boolean).join(' · '))}</p>
            ${A.state.status === 'error' ? '<div class="za-row za-center"><button type="button" data-za="retry" class="za-secondary">إعادة المحاولة</button></div>' : ''}
            ${resume}
            <details class="za-options" data-night="${n}" ${optionsOpen ? 'open' : ''}>
                <summary>القارئ والتكرار وتحديد مقطع</summary>
                <div class="za-grid">
                    <label>القارئ<select data-za-change="rec">${recOptions(rec.id)}</select></label>
                    <label>تكرار الآية<select data-za-change="ayah-repeat"><option value="off" ${A.state.repeat.mode !== 'ayah' ? 'selected' : ''}>دون تكرار</option>${repeatOptions(A.state.repeat.mode === 'ayah' ? A.state.repeat.count : -1)}</select></label>
                    <label>الانتظار بين التكرارات<select data-za-change="gap">${gapOptions(A.prefs.gap)}</select></label>
                </div>
                <fieldset class="za-range">
                    <legend>تحديد مقطع من هذا الجزء</legend>
                    <label>من سورة${from.surah}</label>
                    <label>آية${from.ayah}</label>
                    <label>إلى سورة${to.surah}</label>
                    <label>آية${to.ayah}</label>
                    <button type="button" data-za="range-play" class="za-secondary">تشغيل المقطع المحدد</button>
                </fieldset>
            </details>
            <p class="za-note">تُشغَّل التلاوة من مصدر صوتي خارجي (${esc(rec.sourceName)}) وتحتاج إلى الإنترنت.</p>
        </section>`);
        tick();
    }

    // لوحة الخيارات تبقى في مكانها أثناء التشغيل: وإلا ضاع المقطع المحدد وأُغلقت القوائم مع كل آية
    function paintPlayer(host, n, html) {
        const old = host.querySelector('section.za-card');
        const keep = old && old.querySelector('.za-options');
        if (!keep || keep.dataset.night !== String(n)) { host.innerHTML = html; return; }
        const tpl = document.createElement('template');
        tpl.innerHTML = html.trim();
        const fresh = tpl.content.firstElementChild;
        const freshOptions = fresh.querySelector('.za-options');
        freshOptions.querySelectorAll('select[data-za-change]').forEach((sel) => {
            const current = keep.querySelector('select[data-za-change="' + sel.dataset.zaChange + '"]');
            if (current && current !== document.activeElement) current.value = sel.value;
        });
        Array.from(old.children).forEach((c) => { if (c !== keep) c.remove(); });
        let after = false;
        Array.from(fresh.children).forEach((c) => {
            if (c === freshOptions) after = true;
            else if (after) old.appendChild(c);
            else old.insertBefore(c, keep);
        });
    }

    // المقطع المحدد يُقَص من حدود الجزء نفسه (يشمل السور الواقعة بينهما)
    function rangeFromInputs(n) {
        const val = (id) => Number(D.normalizeDigits(document.getElementById(id).value));
        const fs = val('za-from-s'), fa = val('za-from-a'), ts = val('za-to-s'), ta = val('za-to-a');
        const juz = D.juzSegments(n);
        const inside = (s, a) => juz.some((x) => x.s === s && a >= x.from && a <= x.to);
        if (!inside(fs, fa) || !inside(ts, ta) || fs > ts || (fs === ts && fa > ta)) return null;
        return juz.filter((x) => x.s >= fs && x.s <= ts).map((x) => ({ s: x.s, from: x.s === fs ? fa : x.from, to: x.s === ts ? ta : x.to }));
    }

    function playNight(n, opts) {
        openNight = n;
        miniSticky = false;
        A.play({ segments: D.juzSegments(n), context: { kind: 'night', night: n, label: 'ورد الليلة ' + n } }, Object.assign({ rec: selected() }, opts));
    }

    /* ---------- أزرار المقاطع الموضوعية ---------- */
    function renderSections() {
        document.querySelectorAll('[data-za-range]').forEach((slot) => {
            const segments = D.parseRange(slot.dataset.zaRange);
            if (!segments) { slot.innerHTML = ''; return; }
            const active = A.state.session && A.state.session.context.key === slot.dataset.zaKey;
            const on = active && playing();
            slot.innerHTML = btn('section', on ? ICON.pause : ICON.headphones, (on ? 'إيقاف المقطع ' : 'استمع للمقطع ') + slot.dataset.zaRange, 'class="za-icon za-section' + (active ? ' is-active' : '') + '"')
                + (active ? btn('repeat-range', ICON.repeat, 'تكرار المقطع', `class="za-icon" aria-pressed="${A.state.repeat.mode === 'range'}"`) + `<span class="za-live">${on ? 'يُشغَّل الآن' : esc(statusText())}</span>` : '');
        });
    }
    function playSection(slot) {
        const key = slot.dataset.zaKey;
        if (A.state.session && A.state.session.context.key === key && A.state.status !== 'error') { A.toggle(); return; }
        const segments = D.parseRange(slot.dataset.zaRange);
        if (!segments) return;
        miniSticky = false;
        const night = Number(slot.dataset.zaNight);
        const ok = A.play({ segments, context: { kind: 'section', night, key, label: slot.dataset.zaRange } }, { rec: selected() });
        if (!ok) showToast(A.state.error, 'warn');
    }

    /* ---------- دفتر التثبيت ---------- */
    function findItem(id) {
        return state.retentionItems.find((i) => i.id === id) || DEMO_RETENTION.find((i) => i.id === id);
    }
    function itemRef(item) {
        const r = item.audioRef;
        if (r && D.validRef(Number(r.s), Number(r.a))) return { s: Number(r.s), a: Number(r.a) };
        return D.parseAyahRef(item.surah, item.ayah);
    }
    function compareRef(item) {
        const r = item.compareRef;
        if (r && D.validRef(Number(r.s), Number(r.a))) return { s: Number(r.s), a: Number(r.a) };
        return item.compare ? D.parseAyahRef(item.compare) : null;
    }
    const refText = (r) => D.surahName(r.s) + ' ' + r.a;

    function renderRetention() {
        document.querySelectorAll('[data-za-ret]').forEach((slot) => {
            const item = findItem(slot.dataset.zaRet);
            if (!item) return;
            const ref = itemRef(item);
            if (!ref) {
                slot.innerHTML = btn('ret-options', ICON.headphones, 'حدد السورة والآية للاستماع', 'class="za-chip"', 'حدد الآية للاستماع');
                return;
            }
            const active = A.state.session && A.state.session.context.key === 'ret:' + item.id;
            const on = active && playing();
            slot.innerHTML = btn('ret-play', on ? ICON.pause : ICON.play, (on ? 'إيقاف ' : 'استمع للآية ') + refText(ref), 'class="za-chip"', on ? 'إيقاف' : 'استمع للآية')
                + btn('ret-repeat', ICON.repeat, 'تكرار الآية', 'class="za-chip"', 'تكرار')
                + (compareRef(item) ? btn('ret-compare', ICON.headphones, 'استمع للمقارنة مع ' + refText(compareRef(item)), 'class="za-chip"', 'استمع للمقارنة') : '')
                + btn('ret-options', ICON.headphones, 'خيارات الاستماع', 'class="za-chip"', 'خيارات');
        });
    }

    function playAyahs(item, refs, repeat) {
        miniSticky = false;
        const night = document.getElementById('night-audio');
        const session = {
            segments: refs.map((r) => ({ s: r.s, from: r.a, to: r.a })),
            context: { kind: refs.length > 1 ? 'compare' : 'ayah', night: night ? Number(night.dataset.night) : 0, key: 'ret:' + item.id, label: refs.map(refText).join(' ثم ') }
        };
        const count = repeat === undefined ? 1 : repeat;
        const mode = count === 1 ? 'none' : (refs.length > 1 ? 'range' : 'ayah');
        if (!A.play(session, { rec: selected(), repeatMode: mode, repeatCount: count })) showToast(A.state.error, 'warn');
    }

    function refFields(prefix, ref) {
        const p = quranPicker({ surahId: prefix + '-s', ayahId: prefix + '-a', surah: ref ? ref.s : 0, ayah: ref ? ref.a : 0, surahPlaceholder: 'اختر السورة' });
        return `<div class="za-ref"><label>السورة${p.surah}</label><label>الآية${p.ayah}</label></div>`;
    }
    function readRef(prefix) {
        const s = Number(document.getElementById(prefix + '-s').value);
        const a = Number(D.normalizeDigits(document.getElementById(prefix + '-a').value));
        return D.validRef(s, a) ? { s, a } : null;
    }
    function openRetention(id) {
        const item = findItem(id);
        if (!item) return;
        const ref = itemRef(item), cmp = compareRef(item);
        openInfoDialog('الاستماع للموضع', `<div class="za-dialog" data-za-item="${esc(item.id)}">
            <p class="font-bold">${esc(item.surah)} ${item.ayah ? '(' + esc(item.ayah) + ')' : ''}</p>
            ${item.hint ? `<p class="text-sm">${esc(item.hint)}</p>` : ''}
            ${ref ? '' : '<p class="text-sm">تعذّر تحديد الآية من نص الموضع. اختر السورة والآية، ويبقى نصك وملاحظتك كما هما.</p>'}
            ${refFields('za-ret', ref)}
            <div class="za-grid">
                <label>عدد مرات التشغيل<select id="za-ret-count">${repeatOptions(A.prefs.repeat)}</select></label>
                <label>الانتظار بين التكرارات<select id="za-ret-gap">${gapOptions(A.prefs.gap)}</select></label>
            </div>
            <button type="button" data-za="dlg-play" class="za-primary">استمع للآية</button>
            <fieldset class="za-range"><legend>الموضع المشابه (كما تسجّله أنت)</legend>
                ${refFields('za-cmp', cmp)}
                <label>ترتيب المقارنة<select id="za-cmp-order"><option value="self">موضعي ثم المشابه</option><option value="other">المشابه ثم موضعي</option></select></label>
                <div class="za-row"><button type="button" data-za="dlg-similar" class="za-secondary">استمع للمشابه</button><button type="button" data-za="dlg-compare" class="za-secondary">استمع للمقارنة</button></div>
            </fieldset>
        </div>`);
    }
    function dialogAction(kind) {
        const box = document.querySelector('[data-za-item]');
        if (!box) return;
        const item = findItem(box.dataset.zaItem);
        const ref = readRef('za-ret'), cmp = readRef('za-cmp');
        if (kind !== 'dlg-similar' && !ref) { showToast('اختر سورة ورقم آية صحيحين', 'warn'); return; }
        if (kind !== 'dlg-play' && !cmp) { showToast('اختر سورة وآية الموضع المشابه', 'warn'); return; }
        const count = Number(document.getElementById('za-ret-count').value);
        const order = document.getElementById('za-cmp-order').value;
        A.setPrefs({ gap: Number(document.getElementById('za-ret-gap').value), repeat: count });
        if (!item.isDemo) {
            if (ref) item.audioRef = ref;
            if (cmp) item.compareRef = cmp;
            saveState();
        }
        closeInfoDialog();
        renderApp();
        if (kind === 'dlg-play') playAyahs(item, [ref], count);
        else if (kind === 'dlg-similar') playAyahs(item, [cmp], count);
        else playAyahs(item, order === 'other' ? [cmp, ref] : [ref, cmp], count);
    }

    /* ---------- المشغّل المصغّر ---------- */
    function miniHost() {
        let m = document.getElementById('za-mini');
        if (!m) {
            m = document.createElement('div');
            m.id = 'za-mini';
            m.setAttribute('role', 'region');
            m.setAttribute('aria-label', 'المشغل المصغر');
            m.hidden = true;
            document.body.appendChild(m);
        }
        return m;
    }
    function renderMini() {
        const m = miniHost();
        const s = A.state;
        const wanted = !!s.session && (A.isActive() || s.status === 'error' || (s.status === 'paused' && miniSticky));
        const show = wanted && !hostVisible && !document.body.classList.contains('landing') && document.documentElement.getAttribute('data-mode') !== 'landing';
        m.hidden = !show;
        document.body.classList.toggle('za-mini-open', show);
        if (!show) { m.innerHTML = ''; return; }
        m.innerHTML = `<div class="za-mini-text"><strong>${esc(unitLabel(currentUnit()))}</strong><span>${esc(statusText() || D.reciterName(s.rec))}</span></div>
            ${btn('prev', ICON.prev, 'الآية السابقة', 'class="za-icon"')}
            ${btn('mini-toggle', playIcon(), playLabel(), 'class="za-round"')}
            ${btn('next', ICON.next, 'الآية التالية', 'class="za-icon"')}
            ${btn('close', ICON.close, 'إغلاق المشغل', 'class="za-icon"')}`;
    }

    function watchHost() {
        const host = document.getElementById('night-audio');
        if (observer) observer.disconnect();
        hostVisible = false;
        if (!host) return;
        if (!('IntersectionObserver' in window)) { hostVisible = true; return; }
        const r = host.getBoundingClientRect();
        hostVisible = r.bottom > 0 && r.top < innerHeight;
        observer = new IntersectionObserver((entries) => {
            const v = entries[entries.length - 1].isIntersecting;
            if (v !== hostVisible) { hostVisible = v; renderMini(); }
        });
        observer.observe(host);
    }

    const fmt = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
    function tick() {
        const t = document.querySelector('[data-za-time]');
        if (!t) return;
        const p = A.position(), u = currentUnit();
        if (!p || !u || !['playing', 'paused'].includes(A.state.status)) { t.textContent = ''; return; }
        const end = p.end === null ? p.duration : p.end;
        if (!isFinite(end) || end <= p.start) { t.textContent = ''; return; }
        const done = Math.min(end - p.start, Math.max(0, p.time - p.start));
        t.textContent = (u.whole ? 'السورة: ' : 'الآية: ') + 'مضى ' + fmt(done) + ' · بقي ' + fmt(end - p.start - done);
    }

    // إعادة الرسم لا تسرق تركيز لوحة المفاتيح من الزر المضغوط
    function update() {
        const f = document.activeElement;
        const key = f && f.dataset && f.dataset.za;
        const box = key && f.closest('#night-audio, #za-mini, [data-za-range], [data-za-ret]');
        renderNight(); renderSections(); renderRetention(); renderMini();
        if (box && box.isConnected && !f.isConnected) {
            const again = box.querySelector('[data-za="' + key + '"]') || box.querySelector('[data-za="toggle"], [data-za="mini-toggle"]');
            if (again && !again.disabled) again.focus({ preventScroll: true });
        }
    }

    /* ---------- إعدادات التلاوة ---------- */
    function renderSettings() {
        if (!list.length) return;
        let d = document.getElementById('set-d-audio');
        if (!d) {
            const before = document.getElementById('set-d-backup');
            if (!before) return;
            d = document.createElement('details');
            d.className = 'set-details';
            d.id = 'set-d-audio';
            // تُحفظ فوراً في تفضيلات الصوت؛ فلا تُعدّ تعديلاً معلقاً في نافذة الإعدادات
            ['input', 'change'].forEach((ev) => d.addEventListener(ev, (e) => e.stopPropagation()));
            before.parentNode.insertBefore(d, before);
        }
        d.open = false;
        d.innerHTML = `<summary class="set-summary">إعدادات التلاوة والاستماع</summary>
            <div class="set-body za-dialog">
                <label>القارئ المفضل<select data-za-change="rec">${recOptions(selected().id)}</select></label>
                <label>عدد مرات التكرار الافتراضي<select data-za-change="pref-repeat">${repeatOptions(A.prefs.repeat)}</select></label>
                <label>مدة الانتظار بين التكرارات<select data-za-change="gap">${gapOptions(A.prefs.gap)}</select></label>
                <label class="za-check"><input type="checkbox" data-za-change="follow" ${A.prefs.follow ? 'checked' : ''}> متابعة آخر موضع استماع</label>
                <p class="za-note">يُحفظ ذلك على جهازك فقط، ولا يُرسل سجل استماعك إلى أي خادم. التلاوة من مصدر خارجي.</p>
            </div>`;
    }

    function onChange(el) {
        const kind = el.dataset.zaChange;
        if (kind === 'rec') {
            const rec = list.find((r) => r.id === el.value);
            if (rec && !A.setRecording(rec)) showToast('هذا التسجيل لا يملك توقيتات دقيقة لهذا المقدار', 'warn');
        } else if (kind === 'ayah-repeat') {
            if (el.value === 'off') A.setRepeat('none'); else A.setRepeat('ayah', Number(el.value));
        } else if (kind === 'gap') A.setPrefs({ gap: Number(el.value) });
        else if (kind === 'pref-repeat') { A.setPrefs({ repeat: Number(el.value) }); A.state.repeat.count = Number(el.value); }
        else if (kind === 'follow') A.setPrefs({ follow: el.checked });
    }

    function onClick(e) {
        const b = e.target.closest('[data-za]');
        if (!b || b.disabled) return;
        const action = b.dataset.za;
        const host = b.closest('#night-audio');
        const night = host ? Number(host.dataset.night) : 0;
        const ret = b.closest('[data-za-ret]');
        const item = ret ? findItem(ret.dataset.zaRet) : null;
        const slot = b.closest('[data-za-range]');
        switch (action) {
            case 'open': openNight = Number(b.closest('#night-audio').dataset.night); renderNight(); break;
            case 'night-play': playNight(night); break;
            case 'resume-last': {
                const l = A.last;
                if (!l) break;
                openNight = l.night;
                const rec = list.find((r) => r.id === l.rec);
                A.play({ segments: l.segments, context: l.context }, { rec: rec || selected(), from: { s: l.s, a: l.a }, offset: rec ? l.t : 0 });
                break;
            }
            case 'toggle': miniSticky = false; A.toggle(); break;
            case 'mini-toggle': miniSticky = true; A.toggle(); break;
            case 'retry': A.resume(); break;
            case 'prev': A.prev(); break;
            case 'next': A.next(); break;
            case 'replay': A.replay(); break;
            case 'repeat-range': A.setRepeat(A.state.repeat.mode === 'range' ? 'none' : 'range', 0); break;
            case 'close': openNight = 0; optionsOpen = false; miniSticky = false; A.close(); break;
            case 'range-play': {
                const segments = rangeFromInputs(night);
                if (!segments) { showToast('حدد بداية ونهاية صحيحتين داخل هذا الجزء', 'warn'); break; }
                A.play({ segments, context: { kind: 'range', night, label: 'مقطع محدد من الجزء ' + night } }, { rec: selected() });
                break;
            }
            case 'section': playSection(slot); break;
            case 'ret-play': {
                if (A.state.session && A.state.session.context.key === 'ret:' + item.id && A.state.status !== 'error') A.toggle();
                else playAyahs(item, [itemRef(item)], 1);
                break;
            }
            case 'ret-repeat': playAyahs(item, [itemRef(item)], A.prefs.repeat === 1 ? 3 : A.prefs.repeat); break;
            case 'ret-compare': playAyahs(item, [itemRef(item), compareRef(item)], 1); break;
            case 'ret-options': openRetention(ret.dataset.zaRet); break;
            case 'dlg-play': case 'dlg-similar': case 'dlg-compare': dialogAction(action); break;
        }
    }

    let wired = false;
    function wire() {
        if (wired) return;
        wired = true;
        document.addEventListener('click', onClick);
        document.addEventListener('change', (e) => { const el = e.target.closest && e.target.closest('[data-za-change]'); if (el) onChange(el); }, true);
        document.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('za-options')) optionsOpen = e.target.open; }, true);
        A.subscribe(update);
        A.onTick(tick);
    }

    window.ZadAudioUI = {
        init,
        available: () => list.length > 0,
        afterRender() {
            if (!list.length) return;
            renderNight(); renderSections(); renderRetention(); watchHost(); renderMini();
        },
        renderSettings,
        juzSegments: (n) => D.juzSegments(n)
    };
})();
