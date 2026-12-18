/* زاد الإمام — وحدة التقويم والموسم المركزية
   مصدر واحد لكل التواريخ. كل الحسابات بالتاريخ المحلي (لا UTC).
   تعمل في المتصفح (window.ZadCalendar) وفي Node للاختبار (module.exports). */
(function (root) {
    'use strict';

    // إعدادات الموسم الحالي. التواريخ «متوقعة» وقابلة للتعديل بحسب ثبوت الرؤية في بلد المستخدم.
    var SEASONS = {
        'ramadan-1448': {
            id: 'ramadan-1448',
            label: 'رمضان 1448هـ',
            planStartISO: '2026-12-19',   // أول يوم في خطة التأهيل
            planDays: 50,                 // مدة التأهيل
            firstNightISO: '2027-02-07',  // تاريخ أول ليلة (مساء هذا اليوم تبدأ ليلة 1 عند المغرب)
            // أول يوم صيام = اليوم التالي لأول ليلة (يُحسب ولا يُخزَّن)
            nights: 30                    // 29 أو 30 بحسب الشهر
        }
    };
    var CURRENT_SEASON_ID = 'ramadan-1448';

    function pad(n) { return String(n).padStart(2, '0'); }
    function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function parseISO(iso) {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
        if (!m) return null;
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }
    function addDays(iso, n) {
        var d = parseISO(iso); if (!d) return null;
        d.setDate(d.getDate() + n);
        return toISO(d);
    }
    // فرق الأيام بين تاريخين محليين (أيام تقويمية، آمن مع تغيير التوقيت الصيفي)
    function diffDays(aISO, bISO) {
        var a = parseISO(aISO), b = parseISO(bISO);
        return Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 86400000);
    }

    // تطبيق التعديلات اليدوية للمستخدم على إعدادات الموسم
    // overrides: { firstNightISO?, nights?, planStartISO? }
    function getSeason(id, overrides) {
        var base = SEASONS[id || CURRENT_SEASON_ID] || SEASONS[CURRENT_SEASON_ID];
        var s = {}; for (var k in base) s[k] = base[k];
        overrides = overrides || {};
        if (overrides.firstNightISO && parseISO(overrides.firstNightISO)) s.firstNightISO = overrides.firstNightISO;
        if (overrides.planStartISO && parseISO(overrides.planStartISO)) s.planStartISO = overrides.planStartISO;
        if (overrides.nights === 29 || overrides.nights === 30) s.nights = overrides.nights;
        s.firstFastISO = addDays(s.firstNightISO, 1);
        s.planEndISO = addDays(s.planStartISO, s.planDays - 1);
        return s;
    }

    // حالة الموسم في تاريخ محلي: before_plan | plan | pre_ramadan | ramadan | after
    // night: رقم الليلة (1..n) في رمضان فقط.
    // قاعدة الليلة: ليلة اليوم = ليلة تاريخه (تبدأ مساءً عند المغرب) وتبقى حتى الفجر؛
    // لذلك قبل الساعة dawnHour (افتراضياً 4) نعدّ الليلة السابقة ما زالت جارية.
    function seasonStatus(season, now, opts) {
        now = now || new Date();
        opts = opts || {};
        var dawnHour = typeof opts.dawnHour === 'number' ? opts.dawnHour : 4;
        var today = toISO(now);
        var nightDate = now.getHours() < dawnHour ? addDays(today, -1) : today;
        var rel = diffDays(nightDate, season.firstNightISO); // 0 = ليلة 1
        var planRel = diffDays(today, season.planStartISO);
        var res = { today: today, nightDate: nightDate, season: season.id };
        if (rel >= season.nights) { res.state = 'after'; res.daysSinceRamadan = rel - season.nights + 1; return res; }
        if (rel >= 0) { res.state = 'ramadan'; res.night = rel + 1; res.nightsTotal = season.nights; return res; }
        res.daysUntilRamadan = Math.max(0, diffDays(season.firstNightISO, today));
        if (planRel < 0) { res.state = 'before_plan'; res.daysUntilPlan = -planRel; return res; }
        if (planRel < season.planDays) { res.state = 'plan'; res.planDay = planRel + 1; return res; }
        res.state = 'pre_ramadan';
        return res;
    }

    var api = {
        SEASONS: SEASONS, CURRENT_SEASON_ID: CURRENT_SEASON_ID,
        toISO: toISO, parseISO: parseISO, addDays: addDays, diffDays: diffDays,
        getSeason: getSeason, seasonStatus: seasonStatus
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    root.ZadCalendar = api;
})(typeof window !== 'undefined' ? window : globalThis);
