/* مشغّل التلاوة المركزي: عنصر Audio واحد، قائمة وحدات (آية آية)، تكرار، حفظ آخر موضع محلياً.
   لا يُشغَّل شيء إلا بطلب المستخدم، ولا ينتقل إلى تسجيل آخر عند الفشل. لا يُرسل أي شيء إلى Firebase. */
(function () {
    'use strict';
    const D = window.ZadAudioData;
    const STORE_KEY = 'zad_audio_v1';
    const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
    const LOAD_TIMEOUT_MS = 30000;
    const OFFLINE_MSG = 'يحتاج تشغيل التلاوة إلى الاتصال بالإنترنت';

    function readStore() {
        try { const v = JSON.parse(localStorage.getItem(STORE_KEY)); if (v && typeof v === 'object') return v; } catch (e) {}
        return {};
    }
    const stored = readStore();
    const prefs = Object.assign({ rec: '', repeat: 3, gap: 0, follow: true }, stored.prefs || {});
    let last = stored.last || null;
    function writeStore() { try { localStorage.setItem(STORE_KEY, JSON.stringify({ prefs, last })); } catch (e) {} }

    // status: idle | loading | playing | gap | paused | ended | error
    const S = { status: 'idle', rec: null, session: null, i: 0, repeat: { mode: 'none', count: prefs.repeat, done: 0 }, error: '', buffering: false };
    let el = null, unlocked = false, cur = null, token = 0, aborter = null;
    let endTimer = null, gapTimer = null;
    const timingCache = new Map();
    const listeners = [], tickers = [];

    function emit() { listeners.forEach((f) => { try { f(S); } catch (e) { console.error(e); } }); }
    function clearTimers() { clearTimeout(endTimer); clearTimeout(gapTimer); endTimer = gapTimer = null; }

    function element() {
        if (el) return el;
        el = new Audio();
        el.preload = 'none';
        el.addEventListener('timeupdate', () => { check(); tickers.forEach((f) => f()); });
        el.addEventListener('ended', () => { if (S.status === 'playing' && !isSilence()) onUnitEnd(); });
        el.addEventListener('waiting', () => { if (S.status === 'playing') { S.buffering = true; emit(); } });
        el.addEventListener('playing', () => { if (S.buffering) { S.buffering = false; emit(); } schedule(); });
        el.addEventListener('error', () => { if (el.getAttribute('src') && !isSilence() && S.session && S.status !== 'idle') fail(); });
        // إيقاف خارجي (مكالمة، سماعة، مفاتيح الوسائط): نعكسه في الواجهة
        el.addEventListener('pause', () => { if (S.status === 'playing' && !el.ended && !isSilence()) { S.status = 'paused'; clearTimers(); save(); emit(); } });
        el.addEventListener('play', () => { if (S.status === 'paused' && !isSilence()) { S.status = 'playing'; schedule(); emit(); } });
        return el;
    }
    function isSilence() { return !!el && el.getAttribute('src') === SILENCE; }
    // iOS: يُفتح العنصر داخل حدث المستخدم مباشرة، لأن التشغيل الفعلي يأتي بعد جلب التوقيتات
    function unlock() {
        const a = element();
        if (unlocked) return;
        unlocked = true;
        a.src = SILENCE;
        const p = a.play(); if (p && p.catch) p.catch(() => {});
    }

    function fail(message) {
        token++;
        clearTimers();
        if (el) el.pause();
        S.status = 'error';
        S.buffering = false;
        S.error = navigator.onLine === false ? OFFLINE_MSG : (message || 'تعذّر تحميل التسجيل من المصدر. حاول مرة أخرى أو اختر قارئاً آخر.');
        if (el) el.dataset.url = '';
        emit();
    }

    function getTimings(rec, s) {
        const key = rec.id + ':' + s;
        if (timingCache.has(key)) return timingCache.get(key);
        if (!aborter) aborter = new AbortController();
        const ctl = aborter;
        const timer = setTimeout(() => ctl.abort(), LOAD_TIMEOUT_MS);
        const p = fetch(D.timingsUrl(rec, s), { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
            .then((r) => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
            .then((raw) => {
                const t = D.validateTimings(raw, s);
                if (!t) { const e = new Error('timings'); e.userMessage = 'توقيتات آيات سورة ' + D.surahName(s) + ' غير دقيقة في هذا التسجيل، فلا يمكن تشغيلها آية بآية.'; throw e; }
                return t;
            })
            .finally(() => clearTimeout(timer));
        timingCache.set(key, p);
        p.catch(() => timingCache.delete(key));
        return p;
    }

    async function resolve(rec, unit) {
        const url = D.unitUrl(rec, unit);
        if (rec.type === 'ayah' || unit.whole) return { url, start: 0, end: null };
        const t = await getTimings(rec, unit.s);
        // الآية 1 تبدأ من أول الملف (الاستعاذة/البسملة كما سُجّلت)، وآخر آية تُترك حتى نهاية الملف
        return { url, start: unit.a === 1 ? 0 : t[unit.a].start, end: unit.a === D.ayahCount(unit.s) ? null : t[unit.a].end };
    }

    function waitMetadata(tk) {
        return new Promise((res, rej) => {
            const done = (ok) => {
                clearTimeout(timer);
                el.removeEventListener('loadedmetadata', onOk); el.removeEventListener('error', onErr);
                ok ? res() : rej(new Error('load'));
            };
            const onOk = () => done(true), onErr = () => done(false);
            const timer = setTimeout(() => done(tk !== token), LOAD_TIMEOUT_MS);
            el.addEventListener('loadedmetadata', onOk); el.addEventListener('error', onErr);
        });
    }

    async function playUnit(i, opts) {
        const o = opts || {};
        const session = S.session;
        if (!session || !session.units[i]) return;
        const a = element();
        const tk = ++token;
        clearTimers();
        S.i = i; S.status = 'loading'; S.error = ''; S.buffering = false;
        a.pause();
        emit();
        try {
            const r = await resolve(S.rec, session.units[i]);
            if (tk !== token) return;
            const same = a.dataset.url === r.url && a.getAttribute('src') === r.url && a.readyState > 0 && !a.error;
            if (!same) {
                const ready = waitMetadata(tk);
                a.dataset.url = r.url;
                a.preload = 'auto'; // المستخدم طلب التشغيل: بدون ذلك لا تصل بيانات الملف (loadedmetadata)
                a.src = r.url;
                a.load();
                await ready;
                if (tk !== token) return;
            }
            const target = r.start + (o.offset || 0);
            if (!same || Math.abs(a.currentTime - target) > 0.05) a.currentTime = target;
            cur = r;
            save();
            if (o.autoplay === false) { S.status = 'paused'; emit(); return; }
            S.status = 'playing';
            try { await a.play(); }
            catch (e) {
                if (tk !== token) return;
                if (e && e.name === 'NotAllowedError') { S.status = 'paused'; S.error = 'اضغط زر التشغيل للبدء.'; }
                else throw e;
            }
            if (tk !== token) return;
            schedule();
            emit();
        } catch (e) {
            if (tk !== token) return;
            fail(e && e.userMessage);
        }
    }

    function schedule() {
        clearTimeout(endTimer);
        if (S.status !== 'playing' || !cur || cur.end === null) return;
        endTimer = setTimeout(check, Math.max(20, (cur.end - el.currentTime) * 1000));
    }
    function check() {
        if (S.status !== 'playing' || !cur || cur.end === null || isSilence()) return;
        if (el.currentTime >= cur.end - 0.02) onUnitEnd();
        else schedule();
    }

    function afterGap(fn) {
        const gap = Number(prefs.gap) || 0;
        clearTimers();
        if (!gap) { fn(); return; }
        token++;
        S.status = 'gap';
        el.pause();
        emit();
        gapTimer = setTimeout(fn, gap * 1000);
    }

    function onUnitEnd() {
        const session = S.session;
        if (!session) return;
        const rep = S.repeat;
        const i = S.i;
        clearTimers();
        if (rep.mode === 'ayah' && session.units[i].a !== 0) {
            rep.done++;
            if (rep.count === 0 || rep.done < rep.count) { el.pause(); afterGap(() => playUnit(i)); return; }
            rep.done = 0;
        }
        const next = i + 1;
        if (next >= session.units.length) {
            if (rep.mode === 'range') {
                rep.done++;
                if (rep.count === 0 || rep.done < rep.count) { el.pause(); afterGap(() => playUnit(0)); return; }
            }
            finish();
            return;
        }
        continueTo(next);
    }

    async function continueTo(next) {
        const session = S.session, i = S.i, u = session.units[next];
        // داخل الملف نفسه: نواصل دون قفز حتى تبقى الوقفة بين الآيتين كما سجلها القارئ
        if (S.rec.type === 'surah' && !u.whole && !el.ended && u.s === session.units[i].s && u.a === session.units[i].a + 1) {
            const tk = token;
            try {
                const r = await resolve(S.rec, u);
                if (tk !== token || S.session !== session) return;
                S.i = next; cur = r; save(); emit(); schedule();
            } catch (e) { fail(e && e.userMessage); }
            return;
        }
        playUnit(next);
    }

    function finish() {
        token++;
        clearTimers();
        el.pause();
        S.status = 'ended';
        S.repeat.done = 0;
        if (last && S.session && S.session.context.night === last.night) { last = null; writeStore(); }
        emit();
    }

    /* ---------- الواجهة العامة ---------- */
    // session: { segments, context: {kind:'night'|'range'|'section'|'ayah'|'compare', night, key, label} }
    function play(session, opts) {
        const o = opts || {};
        const rec = o.rec || S.rec;
        if (!rec) return false;
        const units = D.buildUnits(session.segments, rec);
        if (!units) {
            stop();
            S.session = { segments: session.segments, context: session.context, units: [] };
            S.rec = rec; S.status = 'error';
            S.error = 'هذا التسجيل بلا توقيتات دقيقة للآيات في هذا المقدار، فلا يمكن تشغيله من أول آية إلى آخر آية بدقة. اختر قارئاً آخر.';
            emit();
            return false;
        }
        unlock();
        if (window.stopActiveVideo) window.stopActiveVideo();
        if (aborter) { aborter.abort(); aborter = null; timingCache.clear(); }
        S.rec = rec;
        S.session = { segments: session.segments, context: session.context, units };
        S.repeat.mode = o.repeatMode || 'none';
        S.repeat.count = o.repeatCount !== undefined ? o.repeatCount : prefs.repeat;
        S.repeat.done = 0;
        let index = 0, offset = 0;
        if (o.from) {
            const k = units.findIndex((u) => u.s === o.from.s && u.a === o.from.a);
            if (k >= 0) { index = k; offset = o.offset || 0; }
        }
        playUnit(index, { offset });
        return true;
    }

    function pause() {
        if (!['playing', 'loading', 'gap'].includes(S.status)) return;
        token++;
        clearTimers();
        S.status = 'paused';
        if (el) el.pause();
        save();
        emit();
    }
    function resume() {
        if (!S.session || !S.session.units.length) return;
        unlock();
        if (window.stopActiveVideo) window.stopActiveVideo();
        if (S.status === 'paused' && cur && el.dataset.url === cur.url && el.getAttribute('src') === cur.url && el.readyState > 0 && !el.ended &&
            el.currentTime >= cur.start - 0.5 && (cur.end === null || el.currentTime < cur.end - 0.05)) {
            S.status = 'playing'; S.error = '';
            el.play().then(() => { schedule(); emit(); }, () => playUnit(S.i));
            return;
        }
        playUnit(S.status === 'ended' ? 0 : S.i);
    }
    function toggle() { if (['playing', 'loading', 'gap'].includes(S.status)) pause(); else resume(); }

    function step(dir) {
        const session = S.session;
        if (!session || !session.units.length) return;
        S.repeat.done = 0;
        const autoplay = ['playing', 'loading', 'gap'].includes(S.status);
        let k = S.i + dir;
        while (session.units[k] && session.units[k].a === 0 && !session.units[k].whole) k += dir;
        if (session.units[k]) { unlock(); playUnit(k, { autoplay }); return; }
        if (session.context.kind !== 'ayah') return;
        const { s, a } = session.units[S.i];
        if (!D.validRef(s, a + dir)) return;
        play({ segments: [{ s, from: a + dir, to: a + dir }], context: session.context }, { repeatMode: S.repeat.mode, repeatCount: S.repeat.count });
    }
    function replay() { if (S.session && S.session.units.length) { unlock(); S.repeat.done = 0; playUnit(S.i); } }

    function setRepeat(mode, count) {
        S.repeat.mode = mode;
        if (count !== undefined) S.repeat.count = Number(count);
        S.repeat.done = 0;
        emit();
    }
    function setPrefs(p) {
        Object.assign(prefs, p);
        if (p.follow === false) last = null;
        writeStore();
        emit();
    }
    // تبديل القارئ: نحافظ على السورة والآية، ونستخدم توقيتات القارئ الجديد (لا ثوانيَ التسجيل السابق)
    function setRecording(rec) {
        if (!S.session || S.rec === rec) { prefs.rec = rec.id; writeStore(); S.rec = rec; emit(); return true; }
        const at = S.session.units[S.i] || (S.session.segments[0] && { s: S.session.segments[0].s, a: S.session.segments[0].from });
        const units = D.buildUnits(S.session.segments, rec);
        if (!units) { emit(); return false; }
        prefs.rec = rec.id; writeStore();
        const wasPlaying = ['playing', 'loading', 'gap'].includes(S.status);
        let k = units.findIndex((u) => u.s === at.s && u.a === at.a);
        if (k < 0) k = units.findIndex((u) => u.s === at.s);
        token++; clearTimers(); if (el) { el.pause(); el.dataset.url = ''; }
        S.rec = rec; S.session.units = units; S.repeat.done = 0;
        unlock();
        playUnit(Math.max(0, k), { autoplay: wasPlaying });
        return true;
    }

    function stop() {
        token++;
        clearTimers();
        if (aborter) { aborter.abort(); aborter = null; timingCache.clear(); }
        if (el) { el.pause(); el.removeAttribute('src'); el.dataset.url = ''; el.load(); }
        unlocked = false;
        cur = null;
        S.status = 'idle'; S.session = null; S.i = 0; S.error = ''; S.buffering = false;
    }
    function close() { save(); stop(); emit(); }

    function save() {
        const session = S.session;
        if (!prefs.follow || !session || !S.rec || !cur || S.status === 'ended') return;
        const ctx = session.context;
        if (!ctx.night || !['night', 'range', 'section'].includes(ctx.kind)) return;
        const u = session.units[S.i];
        if (!u || (el && el.ended)) return;
        const offset = el && el.dataset.url === cur.url ? Math.max(0, el.currentTime - cur.start) : 0;
        last = { rec: S.rec.id, night: ctx.night, juz: ctx.night, s: u.s, a: u.a, t: Math.round(offset * 10) / 10, segments: session.segments, context: ctx, at: Date.now() };
        writeStore();
    }
    window.addEventListener('pagehide', () => { if (S.status === 'playing' || S.status === 'paused') save(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && S.status === 'playing') save(); });
    window.addEventListener('offline', () => { if (S.status === 'loading') fail(); else if (S.status === 'playing' || S.status === 'gap') { S.error = OFFLINE_MSG; emit(); } });
    window.addEventListener('online', () => { if (S.error === OFFLINE_MSG && S.status !== 'error') { S.error = ''; emit(); } });

    window.ZadAudio = {
        state: S, prefs,
        get last() { return last; },
        clearLast() { last = null; writeStore(); emit(); },
        get element() { return el; },
        position: () => (cur && el ? { start: cur.start, end: cur.end, time: el.currentTime, duration: el.duration } : null),
        subscribe: (f) => listeners.push(f),
        onTick: (f) => tickers.push(f),
        play, pause, resume, toggle, replay, close, setRepeat, setPrefs, setRecording,
        next: () => step(1),
        prev: () => step(-1),
        isActive: () => ['loading', 'playing', 'gap'].includes(S.status)
    };
})();
