        /* ==========================================================================
           3. أدوات مساعدة (الإشعارات، النسخ، الطباعة، الوضع الليلي)
           ========================================================================== */

        function showToast(msg, type = 'success', action) {
            const container = document.getElementById('toast-container');
            const el = document.createElement('div');
            el.setAttribute('role', type === 'warn' ? 'alert' : 'status');
            const colors = type === 'warn'
                ? 'bg-goldsoft-600 text-white'
                : 'bg-brand-700 text-white';
            el.className = `${colors} px-4 py-3 rounded-xl shadow-lg text-sm font-bold flex items-center gap-2 pointer-events-auto fade-in`;
            const span = document.createElement('span'); span.textContent = msg; el.appendChild(span);
            if (action) {
                const b = document.createElement('button');
                b.type = 'button'; b.textContent = action.label;
                b.className = 'min-h-[44px] px-3 rounded-lg bg-white/20 hover:bg-white/30 font-extrabold';
                b.onclick = () => { el.remove(); action.fn(); };
                el.appendChild(b);
            }
            container.appendChild(el);
            setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, action ? 7000 : 2600);
        }

        function copyTextSafe(text, successMsg = 'تم النسخ بنجاح') {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try {
                document.execCommand('copy');
                showToast(successMsg);
            } catch (e) {
                showToast('تعذر النسخ التلقائي، يمكنك التحديد يدوياً', 'warn');
            }
            document.body.removeChild(ta);
        }

        function applyDarkMode() {
            document.documentElement.classList.toggle('dark', !!state.darkMode);
            // حالة واحدة للوضع الليلي في الهيدر والإعدادات وقائمة «المزيد»
            const on = !!state.darkMode;
            const hb = document.getElementById('header-dark-btn');
            if (hb) { hb.setAttribute('aria-pressed', on ? 'true' : 'false'); hb.setAttribute('aria-label', on ? 'الوضع الليلي مفعّل — اضغط للتحويل للنهاري' : 'الوضع النهاري مفعّل — اضغط للتحويل لليلي'); }
            const sb = document.getElementById('setting-dark-btn');
            if (sb) sb.setAttribute('aria-checked', on ? 'true' : 'false');
        }

        function toggleDarkMode() {
            state.darkMode = !state.darkMode;
            applyDarkMode();
            saveState();
            showToast(state.darkMode ? 'تم تفعيل الوضع الليلي الهادئ' : 'تم تفعيل الوضع النهاري');
        }

        // المرحلة (الاستعداد/رمضان) لم يعد لها تبديل علوي: تُضبط تلقائياً بالتاريخ، ويمكن تغييرها يدوياً من الإعدادات
        function setPhase(phase, silent) {
            state.phase = phase;
            saveState();
            renderApp();
            if (!silent) showToast(phase === 'ramadan' ? 'تم الانتقال إلى مرحلة رمضان (ليالي القيام)' : 'تم الانتقال إلى مرحلة الاستعداد (ما قبل رمضان)');
        }

        // المرحلة تتبع التاريخ تلقائياً (رمضان يبدأ من أول ليلة)، وللمستخدم تثبيتها يدوياً من الإعدادات
        function autoApplyPhase() { syncSeasonState(); }

        /* ---------- التنقل بالرابط (location.hash): كل تاب له رابط وزر الرجوع يعمل ---------- */
        const HASH_TO_PAGE = { today: 'home', plan: 'plan50', academy: 'academy', review: 'review', ramadan: 'ramadan', awrad: 'awrad' };
        const PAGE_TO_HASH = { home: 'today', plan50: 'plan', academy: 'academy', review: 'review', ramadan: 'ramadan', awrad: 'awrad' };
        let adminMenuRevealed = false;
        let nightTarget = null; // جزء من بطاقة الليلة طُلب بالرابط (#ramadan/night/6/khutbah)

        // تغيير الصفحة = تغيير الـ hash؛ والعرض الفعلي يتم في مستمع hashchange (فيُسجَّل في سجل المتصفح)
        function navigateTo(page) {
            const h = PAGE_TO_HASH[page] || 'today';
            if (location.hash === '#' + h) { showPage(page); return; }
            location.hash = h;
        }

        function navClick(ev, page) {
            if (state.page === page) { ev.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        }

        function showPage(page) {
            if (!PAGE_TO_HASH[page]) page = 'home';
            if (page === 'plan50') {
                // أول فتح للخطة في اليوم: نعرض يوم اليوم تلقائياً بدل آخر يوم تصفحته
                const st = getPlanStatus();
                if (st.state === 'during' && state.plan50LastVisit !== localTodayKey()) {
                    state.plan50SelectedDay = st.day;
                    state.plan50LastVisit = localTodayKey();
                }
            }
            if (page === 'ramadan' && state.lastNightBrowseDate !== todayKey()) {
                state.selectedNight = getCurrentNight();
                state.lastNightBrowseDate = todayKey();
            }
            if (page !== 'ramadan') nightTarget = null;
            stopActiveVideo();
            closeMenu();
            state.page = page;
            if (!state.sectionClicks) state.sectionClicks = { home: 0, plan50: 0, academy: 0, review: 0, ramadan: 0, awrad: 0 };
            state.sectionClicks[page] = (state.sectionClicks[page] || 0) + 1;
            syncSelfParticipant();
            saveState();
            scheduleTelemetrySync();
            renderNavs();
            renderApp();
            window.scrollTo({ top: 0, behavior: 'auto' });
            showHeader();
        }

        // روابط عميقة: #review/juz/5 · #ramadan/night/6 · #plan/day/12 · #academy/card/<id> (الروابط القديمة تعمل كما هي)
        function applyDeepParams(parts) {
            const [, kind, val] = parts;
            if (!kind || !val) return;
            if (kind === 'juz') { const j = parseInt(val, 10); if (j >= 1 && j <= 30) state.reviewFocusJuz = j; }
            else if (kind === 'night') { const n = parseInt(val, 10); if (n >= 1 && n <= 30) { state.selectedNight = n; state.lastNightBrowseDate = todayKey(); state.ramadanSubTab = 'nights';
                const part = parts[3];
                if (/^(tafsir|reflections|rare|asbab|khutbah|quiz|ethic|read|sec-\d{1,2})$/.test(part || '')) { nightTarget = part; state.quickPrep = false; }
            } }
            else if (kind === 'day') { const d = parseInt(val, 10); if (d >= 1 && d <= 50) { state.plan50SelectedDay = d; state.plan50LastVisit = todayKey(); } }
            else if (kind === 'card' && /^[A-Za-z0-9_-]{1,40}$/.test(val)) {
                const c = findAcademyCardById(val);
                if (c) { const t = ACADEMY_DATA.find(t => t.cards.some(x => x.id === val)); if (t) state.academyActiveTrack = t.id; state.academyFocusCard = val; }
            }
        }
        function deepLink(page, kind, val) { location.hash = PAGE_TO_HASH[page] + '/' + kind + '/' + val; }
        function openReviewJuz(j) { deepLink('review', 'juz', j); }
        function openAcademyCard(id) { deepLink('academy', 'card', id); }
        function openPlanDay(d) { state.homeGuideDismissed = true; deepLink('plan50', 'day', d); }

        function applyRoute() {
            const rawHash = (location.hash || '').replace(/^#/, '');
            const parts = rawHash.split('/');
            const h = parts[0].toLowerCase();
            if (h === 'welcome') return; // الصفحة التعريفية: لا علاقة لها بمسارات التطبيق
            if (parts.length >= 3 && HASH_TO_PAGE[h]) { applyDeepParams(parts); state._scrollFocus = true; }
            if (h === 'admin') {
                // رابط سرّي للمشرف: يُظهر عنصر «لوحة الإشراف» في القائمة ويفتح نافذة الدخول
                adminMenuRevealed = true;
                history.replaceState(null, '', '#' + (PAGE_TO_HASH[state.page] || 'today'));
                openAdminAuthModal();
                return;
            }
            const page = HASH_TO_PAGE[h];
            if (page) { showPage(page); return; }
            // لا يوجد hash صالح: نعرض آخر صفحة محفوظة ونثبّت رابطها دون إضافة سجل جديد
            const cur = PAGE_TO_HASH[state.page] ? state.page : 'home';
            history.replaceState(null, '', '#' + PAGE_TO_HASH[cur]);
            showPage(cur);
        }

        /* ---------- القائمة الواحدة في الهيدر ---------- */
        function isAdminKnown() {
            return adminMenuRevealed || !!(window.cloudBridge && window.cloudBridge.isAdmin && window.cloudBridge.isAdmin());
        }

        function renderMenu() {
            const list = document.getElementById('app-menu-list');
            if (!list) return;
            const icon = (p) => `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
            const navEntry = (id, sub) => { const n = NAV_ITEMS.find(x => x.id === id); return { fn: `navigateTo('${id}')`, label: n.label, sub, ic: n.icon }; };
            const items = [
                navEntry('academy', 'بطاقات الصوت والقلوب والفقه'),
                navEntry('awrad', 'أورادك الخاصة والختمات والأذكار'),
                { fn: 'openSearch()', label: 'البحث', sub: 'السور والتفسير والخواطر وبطاقات التأهيل', ic: '<circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.3-4.3"></path>' },
                { fn: 'openLanding()', label: 'الصفحة الرئيسية — عن زاد الإمام', sub: 'تعريف بالمنصة ومميزاتها وكيف تبدأ', ic: '<circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4M12 8h.01"></path>' },
                { fn: 'reopenOnboarding()', label: 'دليل الاستخدام', sub: 'مقدمة سريعة عن التطبيق', ic: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>' },
                { fn: 'openPrivacyInfo()', label: 'الخصوصية', sub: 'ما الذي يُخزَّن وأين', ic: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
                { fn: 'openSuggestionModal()', label: 'مقترحات الأئمة', sub: 'أرسل اقتراحاً أو ملاحظة للمشرف', ic: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' },
                { fn: 'openSettingsModal()', label: 'الإعدادات', sub: 'الكنية، المرحلة، النسخ الاحتياطي والخصوصية', ic: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>' }
            ];
            if (isAdminKnown()) {
                items.push({ fn: 'openAdminAuthModal()', label: 'لوحة الإشراف', sub: 'للمشرفين فقط', ic: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' });
            }
            const ver = (window.ZAD_VERSION && window.ZAD_VERSION.app) ? `<p class="menu-version text-slate-500 dark:text-slate-400">زاد الإمام — الإصدار ${esc(window.ZAD_VERSION.app)}</p>` : '';
            list.innerHTML = items.map(it => `
                <button type="button" role="menuitem" onclick="closeMenu(); ${it.fn}" class="menu-item hover:bg-brand-50 dark:hover:bg-night-soft text-slate-800 dark:text-slate-100">
                    ${icon(it.ic)}
                    <span class="min-w-0"><span class="block">${it.label}</span><span class="menu-sub text-slate-500 dark:text-slate-400">${it.sub}</span></span>
                </button>`).join('') + ver;
        }

        function openMenu() {
            renderMenu();
            document.getElementById('app-menu').classList.remove('hidden');
            const btn = document.getElementById('menu-btn');
            if (btn) btn.setAttribute('aria-expanded', 'true');
            const first = document.querySelector('#app-menu-list .menu-item');
            if (first) first.focus();
        }
        function closeMenu() {
            const m = document.getElementById('app-menu');
            if (!m || m.classList.contains('hidden')) return;
            m.classList.add('hidden');
            const btn = document.getElementById('menu-btn');
            if (btn) { btn.setAttribute('aria-expanded', 'false'); }
        }
        function toggleMenu() {
            const m = document.getElementById('app-menu');
            if (m && m.classList.contains('hidden')) openMenu(); else closeMenu();
        }

        /* ---------- إخفاء الهيدر عند النزول وإظهاره عند الصعود ---------- */
        let lastScrollY = 0;
        function showHeader() { const h = document.getElementById('app-header'); if (h) h.classList.remove('is-hidden'); }
        function initHeaderAutoHide() {
            window.addEventListener('scroll', () => {
                const y = window.scrollY || 0;
                const h = document.getElementById('app-header');
                if (!h) return;
                if (y > lastScrollY + 6 && y > 80) h.classList.add('is-hidden');
                else if (y < lastScrollY - 6 || y < 80) h.classList.remove('is-hidden');
                lastScrollY = y;
            }, { passive: true });
        }

        function stopActiveVideo() {
            const iframe = document.getElementById('plan50-video-iframe');
            if (iframe && iframe.getAttribute('src')) iframe.src = 'about:blank';
        }

        function syncSelfParticipant() {
            const doneCount = Object.values(state.plan50Completed || {}).filter(Boolean).length;
            const phaseLabel = state.phase === 'ramadan' ? 'رمضان' : 'الاستعداد';
            if (!Array.isArray(state.participants)) state.participants = [];
            const idx = state.participants.findIndex(p => p.id === 'p_self');
            const record = { id: 'p_self', nickname: state.nickname, lastActive: todayKey(), completedDays: doneCount, phase: phaseLabel };
            if (idx >= 0) state.participants[idx] = record;
            else state.participants.unshift(record);
        }

        /* ==========================================================================
           4. التنقل (الحاسوب + الهاتف)
           ========================================================================== */

        const NAV_ITEMS = [
            { id: 'home', label: 'لوحة اليوم', shortLabel: 'اليوم', icon: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>' },
            { id: 'plan50', label: 'خطة 50 يوماً', shortLabel: '50 يومًا', icon: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' },
            { id: 'academy', label: 'أكاديمية التأهيل', shortLabel: 'التأهيل', icon: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>' },
            { id: 'review', label: 'المراجعة والتثبيت', shortLabel: 'مراجعة', icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>' },
            { id: 'ramadan', label: 'ليالي رمضان', shortLabel: 'رمضان', icon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>' },
            { id: 'awrad', label: 'الميزان والختمات', shortLabel: 'الأوراد', icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>' }
        ];

        function renderNavs() {
            const dNav = document.getElementById('desktop-nav');
            const mNav = document.getElementById('mobile-nav');
            dNav.innerHTML = NAV_ITEMS.map(item => {
                const active = state.page === item.id;
                return `<a href="#${PAGE_TO_HASH[item.id]}" onclick="navClick(event, '${item.id}')" ${active ? 'aria-current="page"' : ''} class="nav-link w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${active ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-200 border border-brand-200/70 dark:border-brand-700/40' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-night-soft'}">
                    <svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${item.icon}</svg>
                    <span>${item.label}</span>
                </a>`;
            }).join('');

            // شريط الهاتف: 5 عناصر (اليوم، 50 يومًا، المراجعة، رمضان، المزيد). الأكاديمية والأوراد داخل «المزيد» ومن لوحة اليوم
            const MOBILE_IDS = ['home', 'plan50', 'review', 'ramadan'];
            const MOBILE_LABELS = { home: 'اليوم', plan50: '50 يومًا', review: 'المراجعة', ramadan: 'رمضان' };
            const moreActive = state.page === 'academy' || state.page === 'awrad';
            mNav.innerHTML = NAV_ITEMS.filter(i => MOBILE_IDS.includes(i.id)).map(item => {
                const active = state.page === item.id;
                return `<a href="#${PAGE_TO_HASH[item.id]}" onclick="navClick(event, '${item.id}')" ${active ? 'aria-current="page"' : ''} class="nav-link mnav-link flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl font-bold transition-all ${active ? 'bg-brand-50 dark:bg-brand-900/35 text-brand-700 dark:text-brand-200' : 'text-slate-500 dark:text-slate-400'}">
                    <svg class="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${item.icon}</svg>
                    <span class="max-w-full">${MOBILE_LABELS[item.id]}</span>
                </a>`;
            }).join('') + `<button type="button" onclick="toggleMenu()" aria-haspopup="true" aria-controls="app-menu-list" ${moreActive ? 'aria-current="page"' : ''} class="nav-link mnav-link flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl font-bold transition-all ${moreActive ? 'bg-brand-50 dark:bg-brand-900/35 text-brand-700 dark:text-brand-200' : 'text-slate-500 dark:text-slate-400'}">
                    <svg class="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>
                    <span>المزيد</span>
                </button>`;
        }

        /* ==========================================================================
           5. العرض الرئيسي للصفحات
           ========================================================================== */


        /* ==========================================================================
           تبسيط التجربة: شروحات الصفحات + أقسام قابلة للطي
           ========================================================================== */
        const PAGE_INTROS = {
            plan50: { title: 'ما هذه الصفحة؟', text: 'خطة من 50 يوماً قبل رمضان، لكل يوم مهمة صغيرة (درس مرئي أو بطاقة تأهيل مع مراجعة). افتح اليوم المميّز بلون «اليوم النشط»، أنجز مهمته، ثم اضغط «إتمام اليوم». إن فاتك يوم فارجع إليه من المربعات.' },
            academy: { title: 'ما هذه الصفحة؟', text: 'بطاقات قصيرة تقرؤها لتتهيأ للإمامة (الصوت، القلوب، الفقه). اختر بطاقة، اقرأها، ثم اضغط «تمت القراءة» ليزيد تقدمك.' },
            review: { title: 'ما هذه الصفحة؟', text: 'هنا تتابع حفظك: «خريطة الإتقان» تُظهر الأجزاء الثلاثين وما أتقنته منها، و«دفتر التثبيت» تسجّل فيه المواضع التي تتفلّت منك لتظهر لك للمراجعة في أوقاتها، و«المتشابهات» تقارن فيها الآيات المتشابهة.' },
            ramadan: { title: 'كيف أستخدم ليالي رمضان؟', text: 'كل ليلة = جزء من القرآن. ابدأ بمقدار القراءة والتحضير السريع، ثم استمع إلى ورد الليلة إن أحببت، وافتح من الأقسام ما تحتاجه. وعند الانتهاء اضغط «تسجيل إتمام القراءة».' },
            awrad: { title: 'ما هذه الصفحة؟', text: 'ميزانك الخاص: أذكارك وورد يومك (سرّي ومحفوظ على جهازك فقط)، وعدّاد أذكار سريع، وتتبّع ختمتك الشخصية وختمة المحراب، وحلقة الأئمة الجماعية.' }
        };

        function introHtml(page) {
            const cfg = PAGE_INTROS[page];
            if (!cfg) return '';
            const saved = state.dismissedIntros ? state.dismissedIntros[page] : undefined;
            const dismissed = saved === undefined ? page === 'ramadan' : !!saved;
            if (dismissed) {
                return `<div class="mb-3"><button onclick="showIntro('${page}')" class="text-xs font-bold text-skysoft-600 dark:text-skysoft-100 hover:underline">؟ ما هذه الصفحة؟</button></div>`;
            }
            return `
            <div class="mb-5 bg-skysoft-50 dark:bg-night-card border border-skysoft-100 dark:border-night-border rounded-2xl p-4 flex items-start gap-3">
                <span class="shrink-0 w-7 h-7 rounded-full bg-skysoft-600 text-white flex items-center justify-center text-sm font-extrabold" aria-hidden="true">؟</span>
                <div class="flex-1 min-w-0">
                    <h3 class="font-extrabold text-sm text-slate-900 dark:text-white">${cfg.title}</h3>
                    <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1">${cfg.text}</p>
                </div>
                <button onclick="dismissIntro('${page}')" class="shrink-0 px-3 py-1.5 rounded-lg bg-white dark:bg-night-soft border border-skysoft-100 dark:border-night-border text-xs font-bold text-skysoft-600 dark:text-skysoft-100">فهمت</button>
            </div>`;
        }
        function dismissIntro(page) { if (!state.dismissedIntros) state.dismissedIntros = {}; state.dismissedIntros[page] = true; saveState(); renderApp(); }
        function showIntro(page) { if (state.dismissedIntros) state.dismissedIntros[page] = false; saveState(); renderApp(); }
        function dismissHomeGuide() { state.homeGuideDismissed = true; saveState(); renderApp(); }
        function showHomeGuide() { state.homeGuideDismissed = false; saveState(); renderApp(); }

        // كل قسم يُعرَّف بنص التعليق (HTML comment) الذي يسبقه في القالب
        const SECTION_CONFIG = [
            // ليالي رمضان
            { match: 'البحث وشبكة الليالي الثلاثين', key: 'nightPicker', title: 'اختيار ليلة أخرى', hint: 'الانتقال بين الليالي الثلاثين أو البحث باسم السورة', open: false, hideSelector: 'h3' },
            // المراجعة
            { match: 'حاسبة ميزان الإتقان الذاتي', key: 'revCalc', title: 'تقييم جزء (حاسبة الإتقان)', hint: 'سجّل عدد أخطائك في جزء معيّن ليُحسب مستوى إتقانك له', open: false },
            { match: 'نموذج الإضافة السريعة', key: 'revAdd', title: 'إضافة موضع جديد للتثبيت', hint: 'سجّل موضعاً تتفلّت منه ليظهر لك للمراجعة', open: false },
            { match: 'ركن المتشابهات بالعرض المتقابل', key: 'revSimilar', title: 'المتشابهات اللفظية', hint: 'آيات متشابهة معروضة جنباً إلى جنب', open: false, hideSelector: 'h3' },
            // الأوراد
            { match: 'نصوص وعدّاد الأذكار المختصر', key: 'awQuick', title: 'عدّاد الأذكار السريع', hint: 'اضغط على الذكر كلما قلته ليُحسب لك', open: false, hideSelector: 'h3' },
            { match: 'خريطة الثبات الهادئة', key: 'awMap', title: 'خريطة الثبات (آخر 30 يوماً)', hint: 'مربعات تُظهر التزامك بأورادك', open: false },
            // الخطة
            { match: 'دليل الألوان', key: 'planLegend', title: 'ما معنى ألوان المربعات؟', hint: 'منجز، اليوم النشط، يوم فائت', open: false },
            { match: 'بطاقة أكاديمية التأهيل المرتبطة باليوم', key: 'planCard', title: 'بطاقة التأهيل المرتبطة بهذا اليوم', hint: 'قراءة قصيرة مرتبطة بمهمة اليوم', open: false, hideSelector: 'h4' },
            { match: 'ورد المراجعة اليومي ودفتر التثبيت', key: 'planReview', title: 'ورد المراجعة اليومي', hint: 'ما تراجعه اليوم ومواضع التثبيت', open: false },
            // الأكاديمية
            { match: 'مكتبة المصادر الموثوقة', key: 'acSources', title: 'مصادر موثوقة للاستزادة', hint: 'كتب ومراجع مرتبطة بهذا المسار', open: false, hideSelector: 'h3' },
            // الخطة: شبكة الأيام
            { match: 'شبكة أيام الخطة والتصفية', key: 'planGrid', title: 'كل أيام الخطة (50 يوماً)', hint: 'اختر يوماً آخر، أو ارجع إلى يوم فائت', open: false },
            // المراجعة
            { match: 'مخطط المراجعة', key: 'revPlanMap', title: 'مخطط المراجعة وخريطة الإتقان', hint: 'مسار المراجعة والأجزاء الثلاثون وحاسبة الإتقان', open: false, hideSelector: 'h2' },
            { match: 'دفتر التثبيت الذكي (التكرار المتباعد)', key: 'revNotebook', title: 'كل مواضع دفتر التثبيت', hint: 'القائمة الكاملة للمواضع المسجلة وإضافة موضع جديد', open: false, hideSelector: 'h3' },
            // الرئيسية
            { match: 'شريط وقفة المحاسبة السريعة', key: 'homeTips', title: 'وقفة محاسبة سريعة للقلب', hint: 'دقيقة قبل الصلاة وبعدها', open: false, hideSelector: '.sec-hide-title' }
        ];

        function enhanceSections(root) {
            if (!root) return;
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
            const comments = [];
            while (walker.nextNode()) comments.push(walker.currentNode);
            comments.forEach(c => {
                const text = c.nodeValue || '';
                const cfg = SECTION_CONFIG.find(x => text.includes(x.match));
                if (!cfg) return;
                // أول عنصر بعد التعليق (قبل أي تعليق آخر)
                let el = c.nextSibling;
                while (el && el.nodeType !== 1) { if (el.nodeType === 8) return; el = el.nextSibling; }
                if (!el || el.dataset.secDone) return;
                el.dataset.secDone = '1';
                const body = document.createElement('div');
                body.className = 'sec-body mt-3';
                while (el.firstChild) body.appendChild(el.firstChild);
                if (cfg.hideSelector) {
                    const h = body.querySelector(cfg.hideSelector);
                    if (h) h.classList.add('hidden');
                }
                const det = document.createElement('details');
                det.className = 'sec-details';
                const sum = document.createElement('summary');
                sum.className = 'flex items-center justify-between gap-3 cursor-pointer select-none';
                sum.innerHTML = '<span class="min-w-0"><span class="block font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">' + esc(cfg.title) +
                    '</span><span class="block text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">' + esc(cfg.hint) +
                    '</span></span><span class="sec-chevron shrink-0 w-7 h-7 rounded-full bg-slate-100 dark:bg-night-soft text-slate-500 flex items-center justify-center text-xs" aria-hidden="true">▾</span>';
                det.appendChild(sum);
                det.appendChild(body);
                const saved = state.openSections ? state.openSections[cfg.key] : undefined;
                det.open = saved === undefined ? !!cfg.open : !!saved;
                det.addEventListener('toggle', () => {
                    if (!state.openSections) state.openSections = {};
                    if (state.openSections[cfg.key] !== det.open) { state.openSections[cfg.key] = det.open; saveState(); }
                });
                el.appendChild(det);
            });
        }

        /* وحدة رمضان والأوراد (≈60KB): تُحمَّل عند أول فتح لإحدى الصفحتين، وتُخزَّن في SW فتعمل دون اتصال */
        let _ramadanModulePromise = null, _ramadanModuleLoaded = false;
        function loadScript(src) {
            return new Promise((res) => { const s = document.createElement('script'); s.src = src; s.onload = () => res(true); s.onerror = () => { s.remove(); res(false); }; document.head.appendChild(s); });
        }
        function ensureRamadanModule() {
            if (_ramadanModuleLoaded) return Promise.resolve(true);
            if (_ramadanModulePromise) return _ramadanModulePromise;
            _ramadanModulePromise = new Promise((resolve) => {
                // بالترتيب: البيانات أولاً ثم الصفحات، ثم إعادة دمج الملفات الخارجية/المستوردة لتتقدم على المدمج
                loadScript('./js/ramadan-data.js').then((ok) => ok && loadScript('./js/pages-ramadan-awrad.js')).then((ok) => ok && loadScript('./js/night-tools.js')).then((ok) => {
                    if (ok) { _externalMerged.slice().forEach((b) => mergeNightBatchJson(b, true)); _ramadanModuleLoaded = true; }
                    else _ramadanModulePromise = null;
                    resolve(!!ok);
                });
            });
            return _ramadanModulePromise;
        }

        /* التلاوة: ملفاتها لا تُطلب إلا في صفحتي رمضان والمراجعة أو عند فتح الإعدادات. ZAD_FEATURES.audio يعطّلها كلها */
        const audioEnabled = () => !!(window.ZAD_FEATURES && window.ZAD_FEATURES.audio);
        let _audioScripts = null;
        function ensureAudioModule() {
            if (!audioEnabled()) return Promise.resolve(false);
            if (!_audioScripts) {
                const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = './css/audio-player.css'; document.head.appendChild(css);
                _audioScripts = ['audio-data', 'audio-player', 'audio-ui']
                    .reduce((p, name) => p.then((ok) => ok && loadScript('./js/audio/' + name + '.js')), Promise.resolve(true))
                    .then((ok) => { if (!ok) { _audioScripts = null; css.remove(); } return ok; });
            }
            return _audioScripts.then((ok) => (ok ? window.ZadAudioUI.init() : false));
        }

        function openSearch() {
            (window.zadSearch ? Promise.resolve(true) : loadScript('./js/search.js')).then((ok) => {
                if (ok) window.zadSearch.open(); else showToast('تعذّر تحميل البحث. تحقق من الاتصال.', 'warn');
            });
        }

        function focusNightTarget() {
            if (!nightTarget || state.page !== 'ramadan' || !_ramadanModuleLoaded || !NIGHTS_DATA[state.selectedNight]) return;
            const part = nightTarget;
            const group = /^(khutbah|quiz)$/.test(part) ? 'khutbah' : (part === 'ethic' || part === 'read') ? part : 'tafsir';
            const det = openNightGroup(group);
            if (!det) return;
            nightTarget = null;
            let target = null;
            if (part.indexOf('sec-') === 0) target = document.getElementById('night-' + part);
            const heading = { reflections: 'مواطن التدبر', rare: 'غريب الألفاظ', asbab: 'أسباب النزول', quiz: 'بنك مسابقة' }[part];
            if (heading) target = Array.from(det.querySelectorAll('h4')).find((h) => h.textContent.includes(heading));
            setTimeout(() => (target || det).scrollIntoView({ block: 'start' }), 0);
        }

        /* وحدة الخطة والأكاديمية: تُحمَّل عند أول فتح لإحدى الصفحتين */
        let _planModulePromise = null, _planModuleLoaded = false;
        function ensurePlanModule() {
            if (_planModuleLoaded) return Promise.resolve(true);
            if (_planModulePromise) return _planModulePromise;
            _planModulePromise = new Promise((resolve) => {
                const s = document.createElement('script');
                s.src = './js/pages-plan-academy.js';
                s.onload = () => { _planModuleLoaded = true; resolve(true); };
                s.onerror = () => { _planModulePromise = null; resolve(false); };
                document.head.appendChild(s);
            });
            return _planModulePromise;
        }

        function renderApp() {
            if ((state.page === 'plan50' || state.page === 'academy') && !_planModuleLoaded) {
                const pg = state.page;
                const host = document.getElementById('app-content');
                if (host) host.innerHTML = '<p class="p-6 text-center text-base text-slate-500" role="status">جارٍ التحميل…</p>';
                ensurePlanModule().then((ok) => {
                    if (ok && state.page === pg) renderApp();
                    else if (!ok && host) host.innerHTML = '<p class="p-6 text-center text-base text-rose-600" role="alert">تعذّر تحميل القسم. تحقق من الاتصال ثم أعد المحاولة.</p>';
                });
                return;
            }
            if (state.page === 'home' && state.phase === 'ramadan' && !_ramadanModuleLoaded) {
                ensureRamadanModule().then((ok) => { if (ok && state.page === 'home') renderApp(); }); // بيانات الليلة لبطاقة اليوم
            }
            if ((state.page === 'ramadan' || state.page === 'awrad') && !_ramadanModuleLoaded) {
                const pg = state.page;
                const host = document.getElementById('app-content');
                if (host) host.innerHTML = '<p class="p-6 text-center text-base text-slate-500" role="status">جارٍ التحميل…</p>';
                ensureRamadanModule().then((ok) => {
                    if (ok && state.page === pg) renderApp();
                    else if (!ok && host) host.innerHTML = '<p class="p-6 text-center text-base text-rose-600" role="alert">تعذّر تحميل القسم. تحقق من الاتصال ثم أعد المحاولة.</p>';
                });
                return;
            }
            // الدفعات المدمجة للليالي تُحمَّل عند الحاجة فقط (صفحة رمضان، أو الرئيسية في ليلة بعد العاشرة)
            if (typeof _embeddedNightsLoaded !== 'undefined' && !_embeddedNightsLoaded &&
                (state.page === 'ramadan' || (state.page === 'home' && getCurrentNight() > 10))) {
                const pg = state.page;
                ensureEmbeddedNights().then((ok) => { if (ok && state.page === pg) renderApp(); });
            }
            const container = document.getElementById('app-content');
            if (state.page === 'home') container.innerHTML = renderHomePage();
            else if (state.page === 'plan50') container.innerHTML = introHtml('plan50') + renderPlan50Page();
            else if (state.page === 'academy') container.innerHTML = introHtml('academy') + renderAcademyPage();
            else if (state.page === 'review') container.innerHTML = introHtml('review') + renderReviewPage();
            else if (state.page === 'ramadan') container.innerHTML = introHtml('ramadan') + renderRamadanPage();
            else if (state.page === 'awrad') container.innerHTML = introHtml('awrad') + renderAwradPage();
            enhanceSections(container);
            if (state.page === 'ramadan' || state.page === 'review') {
                ensureAudioModule().then((ok) => { if (ok) window.ZadAudioUI.afterRender(); focusNightTarget(); });
            } else if (window.ZadAudioUI) window.ZadAudioUI.afterRender();
            if (state.page === 'review' && state.reviewFocusJuz && state._scrollFocus) scrollToFocus('juz-focus');
            if (state.page === 'academy' && state.academyFocusCard && state._scrollFocus) { scrollToFocus('card-' + state.academyFocusCard); }
            if (state._scrollFocus && state.page === 'academy') state.academyFocusCard = null;
            state._scrollFocus = false;
        }

