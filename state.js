        /* ==========================================================================
           2. إدارة الحالة والتخزين المحلي (LocalStorage)
           ========================================================================== */

        const STORAGE_KEY = 'zad_al_imam_v4_10juz';

        const DEFAULT_STATE = {
            phase: 'pre_ramadan', // pre_ramadan | ramadan
            page: 'home',         // home | academy | review | ramadan | awrad
            darkMode: false,
            nickname: 'رفيق المحراب',
            daysLeft: 30,
            daysLeftManual: null,
            nightFontScale: 'md',
            currentNight: 1,
            dailyTasks: {
                pre_ramadan: { t1: false, t2: false, t3: false, t4: false },
                ramadan: { t1: false, t2: false, t3: false, t4: false }
            },
            academyRead: {},
            academyNotes: {},
            academyActiveTrack: 'voice',
            reviewPlan: '30',
            customPlanDays: 45,
            juzStatus: {}, // { 1: { score: 98, reviewed: true } }
            retentionItems: [], // يبدأ المستخدم الجديد بدفتر فارغ؛ الأمثلة في DEMO_RETENTION (عرض توضيحي فقط)
            selectedNight: 1,
            ramadanSubTab: 'nights', // nights | tahajjud | mosque
            khutbahMode: 'full',     // short | full
            customKhutbahs: {},
            customNightNotes: {},
            ethicsDone: {},
            tahajjudSurahs: ['البقرة (خواتيمها)', 'آل عمران', 'الأنعام'],
            doneInitiatives: {},
            awradLog: {}, // { 'YYYY-MM-DD': { morning, evening, sunnah, secret, sleep } }
            dhikrCounts: {},
            personalKhatma: { goal: 2, completedParts: 0, completedKhatmas: 0 },
            mihrabKhatma: { completedNights: 0 },
            circleStats: { name: 'حلقة أئمة التراويح المباركة', totalParts: 0, totalKhatmas: 0, totalDuas: 0 },
            // بيانات خطة الـ 50 يوماً ولوحة الإشراف
            plan50Completed: {},
            plan50Watched: {},
            plan50Notes: {},
            plan50SelectedDay: 1,
            plan50Filter: 'all',      // all | video | missed | done
            plan50PhaseFilter: 'all', // all | 1..5
            videoServer: 'standard',  // standard (youtube.com) | nocookie (youtube-nocookie.com)
            videoOverrides: {},
            suggestions: [],
            participants: [
                { id: 'p_self', nickname: 'رفيق المحراب', lastActive: localIso(new Date()), completedDays: 0, phase: 'الاستعداد' }
            ],
            sectionClicks: { home: 1, plan50: 0, academy: 0, review: 0, ramadan: 0, awrad: 0 },
            // حقول التتبع السحابي الصامت
            deviceId: '',
            firstVisit: localIso(new Date()),
            visitCount: 0,
            adminActiveTab: 'overview',
            // ===== حقول جديدة (الإصدار 2 من بنية البيانات) =====
            schemaVersion: 2,
            dailyLog: {},             // { 'YYYY-MM-DD': { phase, done: { t1: true } } } — سجل المهام اليومية بالتاريخ المحلي
            seasonOverrides: {},      // { firstNightISO, nights } تعديلات المستخدم على تواريخ الموسم
            phaseMode: 'auto',        // auto (بحسب التاريخ) | manual
            currentNightManual: null, // رقم ليلة يدوي (يُستخدم عند الحاجة فقط)
            lastNightBrowseDate: '',  // آخر يوم فُتحت فيه صفحة رمضان (لإرجاع التصفح لليلة اليوم)
            reviewFocusJuz: null,
            academyFocusCard: null,
            academyLastCard: null,
            nightPrep: {},            // تحضير الليالي: { n: { before, mosque, after } }
            quickPrep: false,
            telemetryConsent: null,   // null لم يُسأل | 'granted' | 'denied'
            onboardingDone: false,
            maghribTime: '18:00'      // موعد تقريبي للمغرب لعرض بداية الليلة فقط
        };

        // أمثلة توضيحية للدفتر: تُعرض فقط عند طلب المستخدم ولا تُحتسب في أي إحصائية
        const DEMO_RETENTION = [
            { id: 'demo_1', juz: 1, surah: 'البقرة', ayah: '35', category: 'mutashabihat', hint: 'في البقرة: «وكلا منها رغداً» بالواو، وفي الأعراف: «فكلا» بالفاء.', compare: 'الأعراف: 19', stage: 1, isDemo: true },
            { id: 'demo_2', juz: 6, surah: 'المائدة', ayah: '8', category: 'hifz', hint: 'الربط بين «قوامين لله شهداء بالقسط» في المائدة و«قوامين بالقسط شهداء لله» في النساء.', compare: 'النساء: 135', stage: 2, isDemo: true }
        ];

        // ترحيل آمن للبيانات القديمة (يُستدعى عند التحميل وعند استيراد نسخة احتياطية).
        // لا يحذف شيئاً من بيانات المستخدم ولا يخترع تواريخ إنجاز لبيانات قديمة غير مؤرخة.
        function migrateState(s) {
            const def = JSON.parse(JSON.stringify(DEFAULT_STATE));
            const out = { ...def, ...s };
            // تأكد من سلامة أنواع الحقول الأساسية (ملف تالف أو ناقص)
            ['dailyLog', 'seasonOverrides', 'juzStatus', 'academyRead', 'plan50Completed', 'plan50Watched', 'plan50Notes', 'awradLog', 'dhikrCounts', 'customNightNotes', 'ethicsDone', 'videoOverrides', 'dailyTasks'].forEach(k => {
                if (!out[k] || typeof out[k] !== 'object' || Array.isArray(out[k])) out[k] = JSON.parse(JSON.stringify(def[k] || {}));
            });
            ['retentionItems', 'suggestions', 'participants'].forEach(k => { if (!Array.isArray(out[k])) out[k] = []; });
            // عدّاد الحلقة التجريبي القديم (148/4/42 كان قيمة افتراضية وهمية): يُصفَّر إن بقي كما هو دون أي تعديل
            const cs = out.circleStats;
            if (cs && Number(cs.totalParts) === 148 && Number(cs.totalKhatmas) === 4 && Number(cs.totalDuas) === 42) out.circleStats = { ...cs, totalParts: 0, totalKhatmas: 0, totalDuas: 0 };
            // الأمثلة التوضيحية القديمة: تُنقل خارج بيانات المستخدم إن لم يعدّلها (وتبقى كما هي إن عدّلها)
            const demoById = {}; DEMO_RETENTION.forEach(d => { demoById[d.id] = d; });
            out.retentionItems = out.retentionItems.filter(it => {
                const d = it && demoById[it.id];
                return !(d && it.hint === d.hint && it.stage === d.stage && it.surah === d.surah);
            });
            out.suggestions = out.suggestions.filter(x => !(x && x.id === 's_demo_1' && !x.reviewed));
            out.retentionItems = out.retentionItems.filter(it => it && typeof it === 'object').map((it, i) => {
                if (!/^[A-Za-z0-9_-]{1,60}$/.test(String(it.id || ''))) it.id = 'ret_m' + Date.now() + '_' + i;
                const st = parseInt(it.stage, 10); it.stage = (st >= 1 && st <= 4) ? st : 1;
                if (!/^\d{4}-\d{2}-\d{2}$/.test(String(it.nextDate || ''))) it.nextDate = localIso(new Date());
                return it;
            });
            // المهام اليومية القديمة (مرتبطة بالمرحلة فقط وبلا تاريخ) تبقى محفوظة كما هي في dailyTasks ولا تُعرض كإنجاز اليوم
            if (out.currentNightManual !== null && out.currentNightManual !== undefined) {
                const n = parseInt(out.currentNightManual, 10);
                out.currentNightManual = (n >= 1 && n <= 30) ? n : null;
            }
            if (!('onboardingDone' in s)) out.onboardingDone = true; // مستخدم قديم: لا مقدمة
            out.schemaVersion = 2;
            return out;
        }

        function loadState() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STATE));
                const parsed = JSON.parse(raw);
                if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('bad state');
                return migrateState(parsed);
            } catch (e) {
                return JSON.parse(JSON.stringify(DEFAULT_STATE));
            }
        }

        // تهريب النصوص قبل إدخالها في innerHTML (حماية من XSS)
        function esc(v) {
            return String(v === undefined || v === null ? '' : v)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        }

        let state = loadState();
        delete state.adminPin; // لم يعد هناك رمز مشرف محلي: الدخول عبر Firebase Authentication
        var cloudConnected = false;
        var cloudTelemetryList = [];
        var cloudSuggestionsList = [];
        let telemetryTimer = null;

        function ensureDeviceIdentity() {
            if (!state.deviceId) {
                const rand = Math.random().toString(36).slice(2, 10);
                state.deviceId = 'imam_' + rand;
            }
            if (!state.firstVisit) state.firstVisit = todayKey();
            state.visitCount = (state.visitCount || 0) + 1;
            if (!state.sectionClicks) state.sectionClicks = { home: 1, plan50: 0, academy: 0, review: 0, ramadan: 0, awrad: 0 };
            saveState();
        }

        function buildTelemetryPayload() {
            const completedDaysList = Object.keys(state.plan50Completed || {})
                .filter(k => state.plan50Completed[k])
                .map(Number)
                .sort((a, b) => a - b);
            const academyReadCount = Object.values(state.academyRead || {}).filter(Boolean).length;
            const retentionCount = (state.retentionItems || []).length;
            const khatmaParts = (state.personalKhatma?.completedParts || 0) + ((state.personalKhatma?.completedKhatmas || 0) * 30);
            return {
                deviceId: state.deviceId,
                nickname: state.nickname || 'إمام مشارك',
                firstVisit: state.firstVisit || todayKey(),
                lastActive: todayKey(),
                lastActiveTs: Date.now(),
                visitCount: state.visitCount || 1,
                completedDaysCount: completedDaysList.length,
                completedDaysList: completedDaysList,
                academyReadCount: academyReadCount,
                retentionCount: retentionCount,
                khatmaParts: khatmaParts,
                sectionClicks: state.sectionClicks || {},
                phase: state.phase === 'ramadan' ? 'رمضان' : 'الاستعداد'
            };
        }

        // الإحصاءات المجهولة وعدّاد الحلقة: لا تُرسل إلا بموافقة صريحة ويمكن سحبها في أي وقت
        function canShareTelemetry() { return state.telemetryConsent === 'granted'; }
        function setTelemetryConsent(on) {
            state.telemetryConsent = on ? 'granted' : 'denied';
            saveState();
            if (on) {
                ensureDeviceIdentity();
                scheduleTelemetrySync();
                showToast('شكراً لمساهمتك. يمكنك إيقافها متى شئت.');
            } else {
                if (window.cloudBridge && window.cloudBridge.deleteTelemetry) window.cloudBridge.deleteTelemetry(state.deviceId);
                showToast('تم إيقاف المشاركة وطلب حذف سجل جهازك من الخادم');
            }
        }

        function scheduleTelemetrySync() {
            if (!canShareTelemetry()) return;
            if (telemetryTimer) clearTimeout(telemetryTimer);
            telemetryTimer = setTimeout(() => {
                if (window.cloudBridge && window.cloudBridge.pushTelemetry) {
                    window.cloudBridge.pushTelemetry(buildTelemetryPayload());
                }
            }, 1200);
        }

        function saveState() {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            } catch (e) {
                showToast('تعذر حفظ البيانات محلياً في المتصفح', 'warn');
            }
        }

        function todayKey() {
            return localIso(new Date());
        }

        function getEffectiveDaysLeft() {
            if (state.daysLeftManual !== null && state.daysLeftManual !== undefined && state.daysLeftManual !== '') {
                return Math.max(0, Number(state.daysLeftManual) || 0);
            }
            return Math.max(0, ZadCalendar.diffDays(getSeasonCfg().firstNightISO, todayKey()));
        }

        function formatArabicDaysLeft(n) {
            if (n === 0) return 'أقبل شهر رمضان المبارك';
            if (n === 1) return 'تبقّى يوم واحد';
            if (n === 2) return 'تبقّى يومان';
            if (n >= 3 && n <= 10) return `تبقّى ${n} أيام`;
            return `تبقّى ${n} يوماً`;
        }

        function setNightFontScale(scale) {
            state.nightFontScale = scale;
            saveState();
            renderApp();
        }

