        function loadCachedExternalBatches() {
            try {
                const raw = localStorage.getItem(EXTERNAL_CACHE_KEY);
                if (!raw) return;
                const cached = JSON.parse(raw);
                if (Array.isArray(cached)) cached.forEach(b => mergeNightBatchJson(b));
            } catch (e) {}
        }

        async function loadExternalJsonBatches() {
            loadCachedExternalBatches();
            const fetchedBatches = [];
            await Promise.all(NIGHT_BATCH_FILES.map(async (file) => {
                try {
                    const resp = await fetch('./' + file, { cache: 'no-cache' });
                    if (!resp.ok) return;
                    const data = await resp.json();
                    if (mergeNightBatchJson(data) > 0) fetchedBatches.push(data);
                } catch (e) {}
            }));
            if (fetchedBatches.length > 0) {
                try { localStorage.setItem(EXTERNAL_CACHE_KEY, JSON.stringify(fetchedBatches)); } catch (e) {}
                if (state.page === 'ramadan' || state.page === 'home') renderApp();
            }
        }

        function handleLocalBatchFiles(ev) {
            const files = ev.target.files;
            if (!files || !files.length) return;
            const cached = (() => { try { return JSON.parse(localStorage.getItem(EXTERNAL_CACHE_KEY) || '[]'); } catch(e){ return []; } })();
            Array.from(files).forEach(file => {
                const reader = new FileReader();
                reader.onload = function(e) {
                    try {
                        const data = JSON.parse(e.target.result);
                        const added = mergeNightBatchJson(data);
                        if (added > 0) {
                            cached.push(data);
                            try { localStorage.setItem(EXTERNAL_CACHE_KEY, JSON.stringify(cached)); } catch(err){}
                            renderApp();
                            showToast(`تم استيراد ${added} أجزاء بنجاح من ${file.name}`);
                        }
                    } catch (err) {
                        showToast(`تعذر قراءة الملف: ${file.name}`, 'warn');
                    }
                };
                reader.readAsText(file, 'utf-8');
            });
        }

        /* ---------- مقدمة المستخدم الجديد (مرة واحدة، قابلة للتخطي) ---------- */
        function ensureDialogHost() {
            let d = document.getElementById('info-dialog');
            if (!d) {
                d = document.createElement('div');
                d.id = 'info-dialog';
                d.className = 'fixed inset-0 z-[70] hidden items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4';
                d.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeInfoDialog(); });
                document.body.appendChild(d);
            }
            return d;
        }
        function openInfoDialog(title, bodyHtml) {
            const d = ensureDialogHost();
            d.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="info-dialog-title" class="bg-white dark:bg-night-card w-full max-w-lg max-h-[90vh] max-h-[90dvh] flex flex-col rounded-2xl border border-slate-200 dark:border-night-border shadow-xl overflow-hidden fade-in">
                <div class="px-5 py-3 border-b border-slate-100 dark:border-night-border flex items-center justify-between shrink-0">
                    <h3 id="info-dialog-title" class="font-bold text-lg text-slate-900 dark:text-white">${esc(title)}</h3>
                    <button type="button" aria-label="إغلاق" onclick="closeInfoDialog()" class="min-h-[44px] min-w-[44px] rounded-lg hover:bg-slate-100 dark:hover:bg-night-soft text-slate-500">✕</button>
                </div>
                <div class="p-5 overflow-y-auto min-w-0 text-base leading-relaxed text-slate-700 dark:text-slate-200 space-y-3">${bodyHtml}</div>
            </div>`;
            if (d.classList.contains('hidden')) d._opener = document.activeElement;
            d.classList.remove('hidden'); d.classList.add('flex');
            // التركيز داخل النافذة ليعمل Escape ولوحة المفاتيح (وتضبطه showOnboarding لاحقاً على أول خيار)
            const cb = d.querySelector('button[aria-label="إغلاق"]'); if (cb) cb.focus();
        }
        function closeInfoDialog() {
            const d = document.getElementById('info-dialog');
            if (d) {
                d.classList.add('hidden'); d.classList.remove('flex'); d.innerHTML = '';
                const o = d._opener; d._opener = null;
                if (o && o.focus && document.contains(o)) { try { o.focus(); } catch (e) {} }
            }
        }

        function openPrivacyInfo() {
            const rows = [
                ['تقدّمك في الخطة والمراجعة والأوراد والختمات والملاحظات ودفتر التثبيت', 'على جهازك فقط (التخزين المحلي)', 'لا', 'نعم: من الإعدادات'],
                ['الاسم المختصر (الكنية)', 'على جهازك', 'فقط مع المشاركة الاختيارية أو عند إرسال اقتراح', 'نعم'],
                ['إحصاءات الاستخدام (ليست مجهولة تماماً): كنيتك، الأيام المنجزة، البطاقات المقروءة، عدد الزيارات، القسم الأكثر استخداماً، ومعرّف جهاز عشوائي', 'الخادم (Firebase) — فقط بموافقتك', 'اختياري، معطّل افتراضياً', 'نعم: إيقاف المشاركة يحذف سجل جهازك'],
                ['إسهامك في عدّاد الحلقة الجماعي (أجزاء/ختمات/أدعية كأرقام مجمّعة)', 'الخادم — فقط بموافقتك', 'اختياري، معطّل افتراضياً', 'تُحفظ بمعرّف مجهول عشوائي (لا اسمك ولا كنيتك) وتُجمع أرقامها للعرض'],
                ['الاقتراحات والملاحظات التي ترسلها بنفسك', 'الخادم', 'عند ضغطك «إرسال» فقط', 'تواصل مع المشرف'],
                ['اتصال بالخادم دون حساب (مصادقة مجهولة من Firebase) لقراءة تحديثات الفيديو وعدّاد الحلقة', 'الخادم', 'لا يحمل بياناتك', '—']
            ];
            openInfoDialog('سياسة الخصوصية', `
                <p>بياناتك الشخصية تبقى على جهازك. لا نرسل أوراد العبادة ولا الملاحظات ولا دفتر التثبيت إلى أي خادم، ولا نبيع بياناتك.</p>
                <div class="space-y-2">${rows.map(r => `<div class="p-3 rounded-xl bg-slate-50 dark:bg-night-soft border border-slate-200 dark:border-night-border text-sm space-y-1">
                    <p class="font-bold">${esc(r[0])}</p><p>المكان: ${esc(r[1])}</p><p>هل يُرسل؟ ${esc(r[2])}</p><p>هل يمكن حذفه؟ ${esc(r[3])}</p></div>`).join('')}</div>
                <p class="text-sm text-slate-500 dark:text-slate-400">الحذف المحلي يمسح بيانات هذا الجهاز فقط. حذف سجل الإحصاءات السحابي يتم بإيقاف المشاركة. نسخك الاحتياطية المصدّرة ملفات عندك ولا نتحكم بها.</p>`);
        }

        function reportContentIssue() {
            closeSettingsModal();
            const where = { home: 'لوحة اليوم', plan50: 'خطة الخمسين يوماً (اليوم ' + (state.plan50SelectedDay || '') + ')', academy: 'أكاديمية التأهيل', review: 'المراجعة', ramadan: 'ليالي رمضان (الليلة ' + (state.selectedNight || '') + ')', awrad: 'الأوراد' }[state.page] || state.page;
            openSuggestionModal();
            const t = document.getElementById('sugg-type'); if (t) t.value = 'ملاحظة علمية';
            const x = document.getElementById('sugg-text'); if (x) { x.value = 'بلاغ عن خطأ في المحتوى — القسم: ' + where + '\nالتفاصيل: '; x.focus(); }
        }

        const ONBOARD_CHOICES = [
            { page: 'plan50', label: 'أريد الاستعداد لرمضان', sub: 'خطة يومية مختصرة' },
            { page: 'review', label: 'أريد مراجعة محفوظي', sub: 'خريطة الإتقان ودفتر التثبيت' },
            { page: 'ramadan', label: 'أريد تحضير ليلة التراويح', sub: 'بطاقة الليلة بتفاصيلها' },
            { page: 'academy', label: 'أريد تصفح المحتوى', sub: 'بطاقات الأكاديمية' }
        ];
        function showOnboarding() {
            // تُعدّ المقدمة «مُشاهَدة» بمجرد ظهورها، فلا تتكرر إن أُغلقت بـ ✕ أو Escape
            if (!state.onboardingDone) { state.onboardingDone = true; saveState(); }
            openInfoDialog('أهلاً بك في زاد الإمام', `
                <p class="font-bold">رفيقك للاستعداد لرمضان وإمامة التراويح، خطوة بخطوة.</p>
                <p>ماذا تريد أن تفعل؟</p>
                <div class="grid gap-2">${ONBOARD_CHOICES.map(c => `<button type="button" onclick="finishOnboarding('${c.page}')" class="w-full min-h-[56px] px-4 py-2 rounded-xl border border-brand-200 dark:border-night-border bg-brand-50 dark:bg-night-soft text-start hover:bg-brand-100">
                    <span class="block font-extrabold text-brand-800 dark:text-brand-200">${c.label}</span><span class="block text-sm text-slate-500 dark:text-slate-400">${c.sub}</span></button>`).join('')}</div>
                <p class="text-sm text-slate-500 dark:text-slate-400">لا حاجة لإنشاء حساب. تبقى بياناتك على جهازك، ولا يُرسل شيء إلا بموافقتك من الإعدادات.</p>
                <button type="button" onclick="finishOnboarding('home')" class="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-night-soft font-bold text-slate-700 dark:text-slate-200">تخطّي المقدمة</button>`);
            const first = document.querySelector('#info-dialog button[onclick^="finishOnboarding"]'); if (first) first.focus();
        }
        function finishOnboarding(page) {
            state.onboardingDone = true;
            state.homeGuideDismissed = true;
            saveState();
            closeInfoDialog();
            navigateTo(page === 'home' ? 'home' : page);
        }
        function reopenOnboarding() { showOnboarding(); }

        /* ---------- تغيّر اليوم أثناء بقاء التطبيق مفتوحاً أو عند العودة من الخلفية ---------- */
        let lastSeenDay = null;
        function checkDayChange() {
            const t = todayKey();
            if (lastSeenDay === null) { lastSeenDay = t; return; }
            if (t === lastSeenDay) return;
            lastSeenDay = t;
            syncSeasonState();
            if (state.page === 'ramadan') { state.selectedNight = getCurrentNight(); state.lastNightBrowseDate = t; }
            if (state.page === 'plan50') { const st = getPlanStatus(); if (st.state === 'during') { state.plan50SelectedDay = st.day; state.plan50LastVisit = t; } }
            saveState();
            renderApp();
        }

        /* ---------- إمكانية الوصول للنوافذ: تركيز، Escape، إعادة التركيز ---------- */
        function initModalA11y() {
            const modals = document.querySelectorAll('[id$="-modal"]');
            modals.forEach(m => {
                let opener = null;
                const dlg = m.firstElementChild;
                if (dlg && !dlg.getAttribute('role')) { dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); }
                new MutationObserver(() => {
                    const open = !m.classList.contains('hidden');
                    if (open && !m._wasOpen) {
                        m._wasOpen = true; opener = document.activeElement;
                        const f = m.querySelector('input:not([type=hidden]):not(.sr-only), select, textarea, button');
                        if (f) setTimeout(() => f.focus(), 30);
                    } else if (!open && m._wasOpen) {
                        m._wasOpen = false;
                        if (opener && opener.focus && document.contains(opener)) opener.focus();
                    }
                }).observe(m, { attributes: true, attributeFilter: ['class'] });
                m.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape') { const c = m.querySelector('button[onclick*="close"]'); if (c) c.click(); }
                    if (e.key === 'Tab') { // حبس التركيز داخل النافذة
                        const f = Array.from(m.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')).filter(x => x.offsetParent !== null || x === document.activeElement);
                        if (!f.length) return;
                        const first = f[0], last = f[f.length - 1];
                        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
                    }
                });
            });
        }

        let __appStarted = false;
        function startApp() {
            if (__appStarted) return;
            __appStarted = true;
            ensureDeviceIdentity();
            syncSelfParticipant();
            applyDarkMode();
            autoApplyPhase();
            lastSeenDay = todayKey();
            document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDayChange(); });
            window.addEventListener('focus', checkDayChange);
            window.addEventListener('pageshow', checkDayChange);
            setInterval(checkDayChange, 60000);
            initModalA11y();
            initHeaderAutoHide();
            window.addEventListener('hashchange', applyRoute);
            applyRoute();
            loadExternalJsonBatches();
            // من وصل برابط مباشر لمحتوى معيّن (مشاركة) لا نحجبه بالمقدمة؛ تظهر في زيارته العادية التالية
            if (!state.onboardingDone && !window.__zadSkipOnboarding && location.hash.split('/').length < 3) showOnboarding();
        }
        window.__zadStartApp = startApp;
        // أثناء عرض الصفحة التعريفية لا يبدأ التطبيق (فلا تُكتب أي بيانات ولا يُنشأ اتصال سحابي) حتى يدخل الزائر
        window.onload = function() {
            if (document.documentElement.getAttribute('data-mode') === 'landing') return;
            startApp();
        };

        function showUpdateBanner(onUpdate) {
            if (document.getElementById('update-banner')) return;
            const b = document.createElement('div');
            b.id = 'update-banner'; b.setAttribute('role', 'status');
            b.className = 'fixed bottom-24 lg:bottom-6 inset-x-3 sm:inset-x-auto sm:start-6 sm:max-w-sm z-[65] bg-brand-800 text-white rounded-2xl shadow-xl p-4 space-y-3';
            b.innerHTML = '<p class="font-bold">يتوفر إصدار جديد من زاد الإمام</p><div class="flex gap-2"><button type="button" id="update-now" class="flex-1 min-h-[44px] rounded-xl bg-white text-brand-800 font-extrabold">تحديث الآن</button><button type="button" id="update-later" class="flex-1 min-h-[44px] rounded-xl bg-white/15 font-bold">لاحقاً</button></div>';
            document.body.appendChild(b);
            document.getElementById('update-now').onclick = function () { b.remove(); onUpdate(); };
            document.getElementById('update-later').onclick = function () { b.remove(); };
        }

        // تسجيل الـ Service Worker ليعمل الموقع بدون إنترنت ويمكن تثبيته كتطبيق
        if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
            window.addEventListener('load', function () {
                navigator.serviceWorker.register('./sw.js').then(function (reg) {
                    function offer(worker) {
                        if (!worker || !navigator.serviceWorker.controller) return; // أول تثبيت: لا حاجة لتنبيه
                        showUpdateBanner(function () { worker.postMessage({ type: 'SKIP_WAITING' }); });
                    }
                    if (reg.waiting) offer(reg.waiting);
                    reg.addEventListener('updatefound', function () {
                        const w = reg.installing;
                        if (w) w.addEventListener('statechange', function () { if (w.state === 'installed') offer(w); });
                    });
                    setInterval(function () { reg.update().catch(function () {}); }, 3600000);
                }).catch(function () {});
                let reloading = false;
                navigator.serviceWorker.addEventListener('controllerchange', function () {
                    if (reloading) return; reloading = true; location.reload(); // بياناتك في localStorage ولا تتأثر
                });
            });
        }
