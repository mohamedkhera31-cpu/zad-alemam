/* بيانات التلاوة ومنطق النطاقات (بلا DOM): حدود الأجزاء، تحليل مراجع الآيات، التسجيلات، التوقيتات.
   يعمل في المتصفح (window.ZadAudioData) وفي Node للاختبارات. */
(function (root) {
    'use strict';

    let meta = null;      // data/audio/juz-boundaries.json
    let catalog = null;   // data/audio/reciters.json
    let nameIndex = null;

    function init(juzMeta, recitersJson) {
        meta = juzMeta;
        catalog = recitersJson || { recitations: [], reciters: [] };
        nameIndex = new Map();
        meta.surahNames.forEach((name, i) => nameIndex.set(normalizeName(name), i + 1));
    }

    const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
    const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
    function normalizeDigits(s) {
        return String(s).replace(/[٠-٩]/g, (d) => AR_DIGITS.indexOf(d)).replace(/[۰-۹]/g, (d) => FA_DIGITS.indexOf(d));
    }
    // للمطابقة فقط؛ النص الأصلي لا يتغير
    function normalizeArabic(s) {
        return String(s || '')
            .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
            .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
            .replace(/\s+/g, ' ').trim();
    }
    function normalizeName(s) { return normalizeArabic(s).replace(/ /g, '').replace(/^سوره/, ''); }

    function surahByName(name) { return nameIndex.get(normalizeName(name)) || null; }
    function surahName(s) { return meta.surahNames[s - 1]; }
    function ayahCount(s) { return meta.ayahCounts[s - 1]; }
    function validRef(s, a) { return Number.isInteger(s) && Number.isInteger(a) && s >= 1 && s <= 114 && a >= 1 && a <= ayahCount(s); }

    /* "البقرة 35" ، "البقرة: ٣٥" ، "سورة البقرة آية 35" ، "البقرة (35)". اسم السورة يجب أن يطابق سورة واحدة تماماً؛ لا تخمين. */
    function parseAyahRef(text, ayahField) {
        const raw = normalizeDigits(String(text || '')).trim();
        if (!raw) return null;
        const m = raw.match(/^(.*?)[\s:،,\-–()]*(?:(?:الآية|الاية|آية|اية)\s*(?:رقم\s*)?)?(\d{1,3})\s*\)?$/);
        let name = raw, ayah = null;
        if (m && m[1]) { name = m[1].replace(/[\s:،,\-–(]+$/, ''); ayah = Number(m[2]); }
        else if (ayahField !== undefined && ayahField !== null && /^\s*\d{1,3}\s*$/.test(normalizeDigits(ayahField))) ayah = Number(normalizeDigits(ayahField));
        if (ayah === null) return null;
        const s = surahByName(name);
        return s && validRef(s, ayah) ? { s, a: ayah } : null;
    }

    /* نطاقات المقاطع الموضوعية: "البقرة: 142 - 157" ، "يونس: 93 - 109 وهود: 1 - 5" ، "البلد إلى القدر" (سور كاملة).
       أي جزء غير واضح يجعل النتيجة null فلا يظهر زر استماع للمقطع. */
    function parseRange(range) {
        const text = normalizeDigits(String(range || '')).trim();
        if (!text) return null;
        const span = text.match(/^([^:\d]+?)\s+إلى\s+([^:\d]+)$/);
        if (span) {
            const from = surahByName(span[1]), to = surahByName(span[2]);
            if (!from || !to || to < from) return null;
            const out = [];
            for (let s = from; s <= to; s++) out.push({ s, from: 1, to: ayahCount(s) });
            return out;
        }
        const parts = text.split(/\s+و\s*(?=[^\d:]+:)/);
        const out = [];
        for (const p of parts) {
            const m = p.trim().match(/^([^:\d]+):\s*(\d{1,3})\s*(?:[-–]\s*(\d{1,3}))?$/);
            if (!m) return null;
            const s = surahByName(m[1]);
            const from = Number(m[2]), to = Number(m[3] || m[2]);
            if (!s || !validRef(s, from) || !validRef(s, to) || to < from) return null;
            out.push({ s, from, to });
        }
        return out.length ? out : null;
    }

    function juzSegments(n) { return meta.juz[n - 1].map(([s, from, to]) => ({ s, from, to })); }

    function describeSegments(segments) {
        if (!segments || !segments.length) return '';
        const a = segments[0], b = segments[segments.length - 1];
        return 'من ' + surahName(a.s) + ' ' + a.from + ' إلى ' + surahName(b.s) + ' ' + b.to;
    }

    /* وحدات التشغيل: آية آية. a=0 = البسملة المنفصلة (ملفات الآيات) أو السورة كاملة (whole) لتسجيل بلا توقيتات.
       يعيد null إن كان التسجيل لا يستطيع تشغيل هذا المقدار بدقة. */
    function buildUnits(segments, rec) {
        const units = [];
        for (const seg of segments) {
            if (!validRef(seg.s, seg.from) || !validRef(seg.s, seg.to) || seg.to < seg.from) return null;
            if (rec.type === 'surah') {
                if (!rec.timings) {
                    if (seg.from !== 1 || seg.to !== ayahCount(seg.s)) return null;
                    units.push({ s: seg.s, a: 0, whole: true });
                    continue;
                }
                if ((rec.timingExclude || []).includes(seg.s)) {
                    // توقيتات هذه السورة غير سليمة في المصدر: لا تُشغَّل إلا كاملة
                    if (seg.from !== 1 || seg.to !== ayahCount(seg.s)) return null;
                    units.push({ s: seg.s, a: 0, whole: true });
                    continue;
                }
            } else if (seg.from === 1 && seg.s !== 1 && seg.s !== 9) {
                units.push({ s: seg.s, a: 0 }); // البسملة: لا في الفاتحة (هي الآية 1) ولا في التوبة
            }
            for (let a = seg.from; a <= seg.to; a++) units.push({ s: seg.s, a });
        }
        return units.length ? units : null;
    }

    const pad3 = (n) => String(n).padStart(3, '0');
    function unitUrl(rec, unit) {
        if (rec.type === 'ayah') return rec.baseUrl + (unit.a === 0 ? '001001' : pad3(unit.s) + pad3(unit.a)) + '.mp3';
        return rec.baseUrl + pad3(unit.s) + '.mp3';
    }
    function timingsUrl(rec, s) {
        // timings.url: ملفات توقيت خاصة بهذا التسجيل (بنفس صيغة MP3Quran)، وإلا فواجهة MP3Quran برقم القراءة
        return rec.timings.url ? rec.timings.url.replace('{surah}', s) : catalog.timingsApi.replace('{surah}', s).replace('{read}', rec.timings.read);
    }

    // يعيد خريطة {آية: {start, end}} بالثواني، أو null إن لم تكن التوقيتات سليمة (لا تخمين ولا إزاحات)
    function validateTimings(raw, s) {
        if (!Array.isArray(raw)) return null;
        const rows = raw.filter((r) => r && Number(r.ayah) >= 1);
        if (rows.length !== ayahCount(s)) return null;
        const out = {};
        let prevEnd = 0;
        for (let i = 0; i < rows.length; i++) {
            const start = Number(rows[i].start_time) / 1000, end = Number(rows[i].end_time) / 1000;
            if (Number(rows[i].ayah) !== i + 1 || !(end > start) || start < prevEnd - 0.001) return null;
            out[i + 1] = { start, end };
            prevEnd = end;
        }
        return out;
    }

    function recordings() {
        return (catalog.recordings || []).filter((r) => r.status === 'enabled');
    }
    function reciterName(rec) {
        const r = (catalog.reciters || []).find((x) => x.id === rec.reciterId);
        return r ? r.name : rec.reciterId;
    }
    // لا يُذكر وجه المد إلا لما وُصف بالقصر؛ وغيره يُعرض دون وصف
    function maddLabel(rec) { return rec.madd === 'qasr' ? 'قصر المنفصل' : ''; }
    function defaultRecordingId() { return catalog.defaultRecording; }

    const api = {
        init, normalizeDigits, normalizeArabic, surahByName, surahName, ayahCount, validRef, parseAyahRef, parseRange,
        juzSegments, describeSegments, buildUnits, unitUrl, timingsUrl, validateTimings, recordings, reciterName, maddLabel, defaultRecordingId
    };
    root.ZadAudioData = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
