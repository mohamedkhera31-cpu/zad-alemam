        /* ---------- الصفحة 1: لوحة اليوم الذكية ---------- */
        function renderHomePage() {
            const totalCards = ACADEMY_DATA.reduce((a, t) => a + t.cards.length, 0);
            const readCards = Object.values(state.academyRead).filter(Boolean).length;
            const reviewedJuz = Object.values(state.juzStatus).filter(j => j.reviewed).length;
            const dueRetention = state.retentionItems.filter(i => i.nextDate <= todayKey()).length; // الأمثلة التوضيحية غير مخزنة فلا تُحتسب
            const plan50Done = Object.values(state.plan50Completed || {}).filter(Boolean).length;
            const currentPlanDay = getPlan50Days()[getCurrentPlanDayNumber() - 1];
            const isRamadan = state.phase === 'ramadan';
            const curNight = getCurrentNight();
            const tasks = isRamadan
                ? [
                    { id: 't1', go: 'review', label: `مراجعة تنبيهات دفتر التثبيت لليلة ${curNight}` },
                    { id: 't2', go: 'ramadan', label: 'قراءة خلاصة التفسير الميسر وغريب الكلمات قبل العشاء' },
                    { id: 't3', go: 'ramadan', label: 'تحضير خاطرة التراويح وسؤال المسابقة للمسجد' },
                    { id: 't4', go: 'awrad', label: 'الترطيب بالماء الفاتر والإحماء الصوتي الهادئ قبل الصلاة' }
                ]
                : [
                    { id: 't1', go: 'review', label: 'إتمام ورد المراجعة المكثفة اليومي وتحديث خريطة الأجزاء' },
                    { id: 't2', go: 'review', label: 'مراجعة المواضع المستحقة اليوم في دفتر التثبيت الذكي' },
                    { id: 't3', go: 'academy', label: 'قراءة بطاقة جديدة من أكاديمية التأهيل (الصوت / القلوب / الفقه)' },
                    { id: 't4', go: 'awrad', label: 'المحافظة على الأذكار وورد خلوة السرّ في الميزان اليومي' }
                ];

            // مهمة إضافية مرتبطة بنشاط فعلي: ختمتك في رمضان، أو درس يوم الخطة النشط قبله
            if (isRamadan) tasks.push({ id: 't5', go: 'awrad', label: 'ختمتك: سجّل جزءاً من تلاوتك اليوم' });
            else if (currentPlanDay && getPlanStatus().state === 'during') tasks.push({ id: 't5', go: 'plan50', label: currentPlanDay.video ? `شاهد درس اليوم ${currentPlanDay.dayNumber} من خطة التأهيل` : (currentPlanDay.cardId ? `اقرأ بطاقة اليوم ${currentPlanDay.dayNumber} من خطة التأهيل` : `أتمّ مهمة اليوم ${currentPlanDay.dayNumber} من خطة التأهيل`) });

            const phaseTasks = getTodayTasksDone();

            const planStatus = getPlanStatus();
            let heroHtml;
            if (isRamadan) {
                const nd = NIGHTS_DATA[curNight];
                heroHtml = `
                    <h2 class="text-2xl sm:text-3xl font-extrabold">ليلة ${curNight} من ${nightsTotal()}</h2>
                    <p class="text-white/90 text-base mt-1">${nd && nd.surahs ? esc(nd.surahs) : 'أعانك الله على إمامة التراويح والتهجد، وفتح عليك في التلاوة والتدبر.'}</p>
                    <button onclick="openNightFromHome(${curNight})" class="btn-hero mt-4">ابدأ بطاقة الليلة ${curNight}</button>`;
            } else if (planStatus.state === 'during' && currentPlanDay) {
                heroHtml = `
                    <p class="text-white/90 text-sm font-bold">اليوم ${currentPlanDay.dayNumber} من 50 — ${currentPlanDay.weekday} ${currentPlanDay.date}</p>
                    <h2 class="text-xl sm:text-2xl font-extrabold mt-1 leading-snug">
                        ${currentPlanDay.video ? `درس مرئي: ${currentPlanDay.video.title}` : (currentPlanDay.cardId ? `بطاقة تأهيل: ${findAcademyCardById(currentPlanDay.cardId)?.title || ''}` : 'يوم مراجعة مكثفة وتثبيت للأوراد')}
                    </h2>
                    <p class="text-white/90 text-base mt-1">${currentPlanDay.reviewTask}</p>
                    <button onclick="${currentPlanDay.video ? `openPlanDayFromHome(${currentPlanDay.dayNumber})` : (currentPlanDay.reviewJuz ? `openReviewJuz(${currentPlanDay.reviewJuz})` : `openPlanDayFromHome(${currentPlanDay.dayNumber})`)}" class="btn-hero mt-4">${currentPlanDay.video ? 'ابدأ درس اليوم' : (currentPlanDay.reviewJuz ? `راجع الجزء ${currentPlanDay.reviewJuz}` : 'ابدأ مهمة اليوم')}</button>`;
            } else {
                const firstDay = planStatus.state === 'before' ? 1 : 50;
                heroHtml = `
                    <h2 class="text-xl sm:text-2xl font-extrabold leading-snug">${planStatus.state === 'before' ? 'خطة الـ 50 يوماً لم تبدأ بعد' : 'انتهت مدة خطة الـ 50 يوماً'}</h2>
                    <p class="text-white/90 text-base mt-1">${planStatusMessage(planStatus)}</p>
                    <button onclick="openPlanDayFromHome(${firstDay})" class="btn-hero mt-4">${planStatus.state === 'before' ? 'اطّلع على اليوم الأول' : 'افتح الخطة'}</button>`;
            }

            return `
            <div class="space-y-5 fade-in">
                <!-- كارت اليوم: ما المطلوب الآن؟ + زر واحد كبير للبدء -->
                <div class="bg-gradient-to-l from-brand-700 via-brand-600 to-skysoft-600 rounded-3xl p-5 sm:p-7 text-white shadow-md">
                    <div class="flex flex-wrap items-center gap-2 mb-2">
                        <span class="inline-block px-3 py-1 rounded-full bg-white/15 text-sm font-bold">
                            ${isRamadan ? (getSeasonStatus().state === 'after' ? 'انتهى رمضان — تقبّل الله منا ومنكم' : `رمضان — الليلة ${curNight}`) : formatArabicDaysLeft(getEffectiveDaysLeft())}
                        </span>
                        <span class="text-sm text-white/85">حيّاك الله، ${esc(state.nickname)}</span>
                    </div>
                    ${heroHtml}
                </div>

                <!-- دليل البداية: يظهر مرة واحدة ويتذكر الإغلاق -->
                ${!state.homeGuideDismissed ? `
                <div class="bg-white dark:bg-night-card rounded-2xl border border-brand-200/80 dark:border-night-border p-4 shadow-sm">
                    <div class="flex items-start justify-between gap-3">
                        <div>
                            <h3 class="font-extrabold text-base text-slate-900 dark:text-white">ابدأ من هنا</h3>
                            <p class="text-sm text-slate-500 dark:text-slate-400 mt-0.5">ثلاث خطوات تكفيك، وكل شيء آخر اختياري.</p>
                        </div>
                        <button onclick="dismissHomeGuide()" class="shrink-0 px-4 rounded-xl bg-brand-50 dark:bg-night-soft border border-brand-200 dark:border-night-border text-sm font-bold text-brand-700 dark:text-brand-200">فهمت</button>
                    </div>
                    <ol class="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-200">
                        <li class="flex gap-2.5"><span class="shrink-0 w-6 h-6 rounded-full bg-brand-600 text-white text-sm font-extrabold flex items-center justify-center">1</span><span>اضغط <strong>الزر الكبير</strong> في بطاقة «اليوم» أعلاه لتبدأ مهمة اليوم.</span></li>
                        <li class="flex gap-2.5"><span class="shrink-0 w-6 h-6 rounded-full bg-brand-600 text-white text-sm font-extrabold flex items-center justify-center">2</span><span>علّم <strong>مهامك اليومية</strong> في الأسفل كلما أنجزتها.</span></li>
                        <li class="flex gap-2.5"><span class="shrink-0 w-6 h-6 rounded-full bg-brand-600 text-white text-sm font-extrabold flex items-center justify-center">3</span><span>تنقّل بين الأقسام من <strong>الشريط السفلي</strong>${isRamadan ? '، وافتح «رمضان» لتحضير ليلتك.' : '، وتبدأ ليالي رمضان تلقائياً مع دخول الشهر.'}</span></li>
                    </ol>
                </div>` : `<div><button onclick="showHomeGuide()" class="min-h-[44px] px-1 text-sm font-bold text-brand-700 dark:text-brand-200 hover:underline">؟ كيف أستخدم التطبيق</button></div>`}

                <!-- مهام اليوم المتكيفة -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 shadow-sm">
                    <h3 class="font-extrabold text-lg mb-3 text-slate-900 dark:text-white">مهامك العملية اليوم</h3>
                    <div class="space-y-2.5">
                        ${tasks.map(t => `
                            <div class="flex items-center gap-1 rounded-xl border border-slate-100 dark:border-night-border">
                                <label class="shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer">
                                    <input type="checkbox" ${phaseTasks[t.id] ? 'checked' : ''} onchange="toggleDailyTask('${t.id}')" aria-label="تمّت: ${esc(t.label)}" class="w-6 h-6 rounded accent-brand-600">
                                </label>
                                <button type="button" onclick="openTaskTarget('${t.id}', '${t.go}')" class="flex-1 min-w-0 min-h-[44px] py-2 pe-3 text-start text-base font-medium ${phaseTasks[t.id] ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'} hover:text-brand-700">${t.label} <span class="text-brand-700 dark:text-brand-200 font-bold text-sm no-underline">‹ افتح</span></button>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <!-- وصول سريع -->
                <div class="grid grid-cols-2 gap-3">
                    <button type="button" onclick="navigateTo('academy')" class="min-h-[56px] rounded-2xl bg-white dark:bg-night-card border border-slate-200/80 dark:border-night-border font-extrabold text-brand-700 dark:text-brand-200">أكاديمية التأهيل</button>
                    <button type="button" onclick="navigateTo('awrad')" class="min-h-[56px] rounded-2xl bg-white dark:bg-night-card border border-slate-200/80 dark:border-night-border font-extrabold text-brand-700 dark:text-brand-200">الأوراد والختمات</button>
                </div>
                <!-- الإحصاءات الحية -->
                <h3 class="font-extrabold text-base text-slate-900 dark:text-white -mb-2">تقدّمك حتى الآن</h3>
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div onclick="navigateTo('academy')" class="cursor-pointer bg-white dark:bg-night-card p-4 rounded-2xl border border-slate-200/80 dark:border-night-border hover:border-brand-300 transition-colors">
                        <p class="text-xs text-slate-500 dark:text-slate-400 font-bold">أكاديمية التأهيل</p>
                        <p class="text-2xl font-extrabold text-brand-600 dark:text-brand-200 mt-1">${readCards} / ${totalCards}</p>
                        <p class="text-[11px] text-slate-400 mt-0.5">بطاقة مقروءة</p>
                    </div>
                    <div onclick="navigateTo('review')" class="cursor-pointer bg-white dark:bg-night-card p-4 rounded-2xl border border-slate-200/80 dark:border-night-border hover:border-skysoft-300 transition-colors">
                        <p class="text-xs text-slate-500 dark:text-slate-400 font-bold">الأجزاء المراجعة</p>
                        <p class="text-2xl font-extrabold text-skysoft-600 dark:text-skysoft-100 mt-1">${reviewedJuz} / 30</p>
                        <p class="text-[11px] text-slate-400 mt-0.5">في خريطة الإتقان</p>
                    </div>
                    <div onclick="navigateTo('review')" class="cursor-pointer bg-white dark:bg-night-card p-4 rounded-2xl border border-slate-200/80 dark:border-night-border hover:border-goldsoft-400 transition-colors">
                        <p class="text-xs text-slate-500 dark:text-slate-400 font-bold">مواضع التثبيت اليوم</p>
                        <p class="text-2xl font-extrabold text-goldsoft-600 dark:text-goldsoft-400 mt-1">${dueRetention}</p>
                        <p class="text-[11px] text-slate-400 mt-0.5">مستحقة للمراجعة الآن</p>
                    </div>
                    <div onclick="navigateTo('plan50')" class="cursor-pointer bg-white dark:bg-night-card p-4 rounded-2xl border border-slate-200/80 dark:border-night-border hover:border-brand-300 transition-colors">
                        <p class="text-xs text-slate-500 dark:text-slate-400 font-bold">خطة الـ 50 يوماً</p>
                        <p class="text-2xl font-extrabold text-brand-600 dark:text-brand-200 mt-1">${plan50Done} / 50</p>
                        <p class="text-[11px] text-slate-400 mt-0.5">يوم تأهيلي منجز</p>
                    </div>
                </div>

                <!-- شريط وقفة المحاسبة السريعة -->
                <div class="bg-goldsoft-50 dark:bg-night-card border border-goldsoft-200 dark:border-goldsoft-600/30 rounded-2xl p-4">
                    <div class="sec-hide-title flex items-center gap-2 font-extrabold text-goldsoft-600 dark:text-goldsoft-400 text-sm mb-2">
                        <span>✦</span>
                        <span>وقفة محاسبة سريعة للقلب (دقيقة قبل وبعد الصلاة)</span>
                    </div>
                    <div class="grid sm:grid-cols-3 gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                        <div class="bg-white/80 dark:bg-night-soft p-3 rounded-xl"><strong>قبل التكبير:</strong> أُجدد النية لله وحده وأسأله الإعانة.</div>
                        <div class="bg-white/80 dark:bg-night-soft p-3 rounded-xl"><strong>أثناء التلاوة:</strong> إن شرد القلب أستعيذ سراً وأعود لمعنى الآية.</div>
                        <div class="bg-white/80 dark:bg-night-soft p-3 rounded-xl"><strong>بعد التسليم:</strong> أستغفر ثلاثاً ولا أُعلّق قلبي بثناء الناس.</div>
                    </div>
                </div>

            </div>`;
        }

        // مهام اليوم مرتبطة بالتاريخ المحلي: تتجدد تلقائياً كل يوم ويبقى سجل الأيام السابقة في state.dailyLog
        function getTodayTasksDone() {
            const rec = state.dailyLog && state.dailyLog[todayKey()];
            return (rec && rec.phase === state.phase && rec.done) ? rec.done : {};
        }
        // يعلّم مهمة اليوم المرتبطة بنشاط فعلي (لا يكفي فتح الصفحة): يُستدعى فقط بعد إنجاز حقيقي
        function autoCompleteTask(id) {
            const key = todayKey();
            if (!state.dailyLog) state.dailyLog = {};
            let rec = state.dailyLog[key];
            if (!rec || rec.phase !== state.phase) rec = state.dailyLog[key] = { phase: state.phase, season: getSeasonCfg().id, done: {} };
            if (!rec.done[id]) { rec.done[id] = true; rec.auto = Object.assign(rec.auto || {}, { [id]: true }); return true; }
            return false;
        }
        // وجهة مهمة اليوم: تفتح المكان الفعلي (جزء اليوم، بطاقة اليوم...) حين يُعرف
        function openTaskTarget(id, go) {
            state.homeGuideDismissed = true;
            const st = getPlanStatus();
            const day = st.state === 'during' ? getPlan50Days()[st.day - 1] : null;
            if (state.phase !== 'ramadan' && day) {
                if (id === 't1' && day.reviewJuz) { openReviewJuz(day.reviewJuz); return; }
                if (id === 't3' && day.cardId) { openAcademyCard(day.cardId); return; }
                if (id === 't5') { openPlanDayFromHome(day.dayNumber); return; }
            }
            if (state.phase === 'ramadan' && (id === 't2' || id === 't3')) { openNightFromHome(getCurrentNight()); return; }
            navigateTo(go);
        }

        function toggleDailyTask(id) {
            const key = todayKey();
            if (!state.dailyLog) state.dailyLog = {};
            let rec = state.dailyLog[key];
            if (!rec || rec.phase !== state.phase) rec = state.dailyLog[key] = { phase: state.phase, season: getSeasonCfg().id, done: {} };
            rec.done[id] = !rec.done[id];
            saveState();
            renderApp();
        }

        function openPlanDayFromHome(dayNum) {
            state.homeGuideDismissed = true;
            state.plan50SelectedDay = dayNum;
            state.plan50LastVisit = localTodayKey();
            navigateTo('plan50');
        }
        function openNightFromHome(n) {
            state.homeGuideDismissed = true;
            state.selectedNight = n;
            state.ramadanSubTab = 'nights';
            navigateTo('ramadan');
        }

        function scrollToFocus(id) {
            const el = document.getElementById(id); if (!el) return;
            let d = el.closest('details'); while (d) { d.open = true; d = d.parentElement ? d.parentElement.closest('details') : null; }
            el.scrollIntoView({ block: 'start', behavior: 'auto' });
        }
