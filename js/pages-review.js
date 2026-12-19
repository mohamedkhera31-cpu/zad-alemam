        /* ---------- الصفحة 3: المراجعة ودفتر التثبيت الذكي ---------- */
        const RET_CAT_LABELS = { hifz: 'تفلّت حفظ', tashkeel: 'ضبط وتشكيل', mutashabihat: 'متشابهات', waqf: 'وقف ونَفَس' };
        const RET_STAGE_COLORS = {
            1: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200',
            2: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200',
            3: 'bg-skysoft-100 text-skysoft-600 dark:bg-skysoft-600/20 dark:text-skysoft-100',
            4: 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200'
        };
        const RET_STAGE_NAMES = { 1: 'جديد (غداً)', 2: 'بعد 3 أيام', 3: 'بعد أسبوع', 4: 'ثابت (كل 15 يوماً)' };
        function retNextText(item) {
            const t = todayKey();
            if (item.nextDate <= t) return 'مستحق للمراجعة اليوم';
            const d = ZadCalendar.diffDays(item.nextDate, t);
            return 'المراجعة القادمة: ' + (d === 1 ? 'غداً' : 'بعد ' + arabicDaysPhrase(d)) + ' (' + item.nextDate + ')';
        }
        function retItemHtml(item) {
            const catLabels = RET_CAT_LABELS, stageColors = RET_STAGE_COLORS;
            const demo = !!item.isDemo;
            return `
                            <div class="p-3.5 rounded-xl border border-slate-200/80 dark:border-night-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div class="space-y-1">
                                    <div class="flex flex-wrap items-center gap-2">
                                        <span class="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-night-soft text-xs font-extrabold">الجزء ${item.juz}</span>
                                        <span class="font-extrabold text-sm text-slate-900 dark:text-white">${esc(item.surah)} ${item.ayah ? '(' + esc(item.ayah) + ')' : ''}</span>
                                        ${demo ? '<span class="px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-night-soft text-xs font-bold">مثال توضيحي</span>' : ''}
                                        <span class="px-2 py-0.5 rounded-lg bg-skysoft-50 dark:bg-skysoft-600/20 text-skysoft-600 dark:text-skysoft-100 text-[11px] font-bold">${catLabels[item.category] || 'ملاحظة'}</span>
                                        <span class="px-2 py-0.5 rounded-lg text-xs font-bold ${stageColors[item.stage]}">المرحلة ${item.stage} / 4 — ${RET_STAGE_NAMES[item.stage]}</span>
                                    </div>
                                    <p class="text-sm text-slate-600 dark:text-slate-300">${esc(item.hint)}</p>
                                    <div data-za-ret="${esc(item.id)}"></div>
                                    ${demo ? '' : `<p class="text-sm text-slate-500 dark:text-slate-400">${retNextText(item)}</p>`}
                                </div>
                                ${demo ? '' : `<div class="flex items-center gap-1.5 shrink-0">
                                    <button onclick="reviewRetentionItem('${item.id}', true)" class="min-h-[44px] px-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold">أتقنته ✓</button>
                                    <button onclick="reviewRetentionItem('${item.id}', false)" class="min-h-[44px] px-3 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/40 text-rose-700 dark:text-rose-200 text-sm font-bold">ترددت ↺</button>
                                    <button aria-label="حذف الموضع" onclick="deleteRetentionItem('${item.id}')" class="min-h-[44px] min-w-[44px] rounded-lg text-slate-400 hover:text-rose-500">✕</button>
                                </div>`}
                            </div>
                        `;
        }

        let showRetDemo = false;
        function renderJuzFocusPanel() {
            const j = state.reviewFocusJuz; if (!j) return '';
            const items = state.retentionItems.filter(i => Number(i.juz) === j);
            const st = state.juzStatus[j] || {};
            return `<div id="juz-focus" class="bg-white dark:bg-night-card rounded-2xl border-2 border-brand-300 dark:border-brand-700 p-5 space-y-3 shadow-sm">
                <div class="flex items-center justify-between gap-2">
                    <h2 class="text-xl font-extrabold text-slate-900 dark:text-white">مراجعة الجزء ${j}</h2>
                    <button type="button" aria-label="إغلاق لوحة الجزء" onclick="closeJuzFocus()" class="min-h-[44px] min-w-[44px] rounded-lg text-slate-500">✕</button>
                </div>
                <p class="text-sm text-slate-500 dark:text-slate-400">${st.reviewed ? 'تمت مراجعته' + (st.lastReviewed ? ' آخر مرة في ' + esc(st.lastReviewed) : '') + (st.score !== undefined ? ' — الإتقان ' + st.score + '%' : '') + '.' : 'لم تسجّل مراجعته بعد.'}</p>
                ${items.length ? `<p class="font-bold text-sm">مواضع هذا الجزء في دفتر التثبيت:</p><div class="space-y-2.5">${items.map(retItemHtml).join('')}</div>` : '<p class="text-sm text-slate-600 dark:text-slate-300">لا مواضع مسجلة لهذا الجزء بعد.</p>'}
                <div class="flex flex-wrap gap-2">
                    <button type="button" onclick="addRetentionForJuz(${j})" class="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-night-soft border border-slate-200 dark:border-night-border font-bold text-sm">تسجيل موضع جديد</button>
                    <button type="button" onclick="markJuzReviewed(${j})" class="min-h-[44px] px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold">انتهيت من المراجعة</button>
                </div></div>`;
        }
        function closeJuzFocus() { state.reviewFocusJuz = null; saveState(); renderApp(); }
        function addRetentionForJuz(j) {
            const sel = document.getElementById('ret-juz'); if (sel) { sel.value = j; sel.dispatchEvent(new Event('change')); }
            focusAddRetention();
        }
        // انتهاء مراجعة جزء: يحدّث خريطة الإتقان (مع الإبقاء على التقييم السابق) ومهمة المراجعة اليومية
        function markJuzReviewed(j) {
            const prev = state.juzStatus[j] || {};
            state.juzStatus[j] = { ...prev, reviewed: true, lastReviewed: todayKey() };
            const linked = autoCompleteTask('t1');
            saveState(); renderApp();
            showToast('تم تسجيل مراجعة الجزء ' + j + (linked ? ' وتحديث مهام اليوم' : ''));
        }
        function retEmptyStateHtml() {
            return `<div class="text-center py-4 space-y-3">
                <p class="text-base font-bold text-slate-700 dark:text-slate-200">لم تسجل أي موضع للتثبيت بعد.</p>
                <p class="text-sm text-slate-500 dark:text-slate-400">أضف أول موضع يتفلّت منك وسنذكّرك بمراجعته في الوقت المناسب.</p>
                <div class="flex flex-wrap justify-center gap-2">
                    <button type="button" onclick="focusAddRetention()" class="min-h-[44px] px-4 rounded-xl bg-brand-600 text-white text-sm font-bold">إضافة موضع جديد</button>
                    <button type="button" onclick="toggleRetDemo()" aria-pressed="${showRetDemo}" class="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-night-soft text-slate-700 dark:text-slate-200 text-sm font-bold border border-slate-200 dark:border-night-border">${showRetDemo ? 'إخفاء المثال التوضيحي' : 'مشاهدة مثال توضيحي'}</button>
                </div>
                ${showRetDemo ? `<div class="space-y-2.5 text-start pt-2"><p class="text-sm font-bold text-slate-500">أمثلة للتوضيح فقط — لا تُحتسب في إحصاءاتك:</p>${DEMO_RETENTION.map(retItemHtml).join('')}</div>` : ''}
            </div>`;
        }
        // يفتح الأقسام القابلة للطي المحيطة بالنموذج ثم يركّز على أول حقل
        function focusAddRetention() {
            const f = document.getElementById('ret-surah'); if (!f) return;
            let d = f.closest('details');
            while (d) { d.open = true; d = d.parentElement ? d.parentElement.closest('details') : null; }
            f.scrollIntoView({ block: 'center' }); f.focus();
        }
        function toggleRetDemo() { showRetDemo = !showRetDemo; renderApp(); }

        function renderReviewPage() {
            const retPicker = quranPicker({ surahId: 'ret-surah', ayahId: 'ret-ayah', ranges: QURAN_JUZ[0], surahPlaceholder: 'اختر السورة', ayahPlaceholder: 'اختر الآية (اختياري)',
                cls: 'w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-night-border bg-white dark:bg-night-card text-sm font-bold' });
            const days = state.reviewPlan === 'custom' ? (state.customPlanDays || 30) : parseInt(state.reviewPlan, 10);
            const partsPerDay = (30 / Math.max(1, days)).toFixed(1);
            const dueItems = state.retentionItems.filter(i => i.nextDate <= todayKey());
            const mutashabihat = state.retentionItems.filter(i => i.category === 'mutashabihat');

            const catLabels = { hifz: 'تفلّت حفظ', tashkeel: 'ضبط وتشكيل', mutashabihat: 'متشابهات', waqf: 'وقف ونَفَس' };
            const stageColors = {
                1: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200',
                2: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200',
                3: 'bg-skysoft-100 text-skysoft-600 dark:bg-skysoft-600/20 dark:text-skysoft-100',
                4: 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200'
            };

            const planStatus = getPlanStatus();
            const todayTask = planStatus.state === 'during' ? getPlan50Days()[planStatus.day - 1].reviewTask : '';
            const shownDue = dueItems.slice(0, 5);

            return `
            <div class="space-y-5 fade-in">
                ${renderJuzFocusPanel()}
                <!-- مراجعة اليوم: ما يخصك الآن فقط -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-brand-200/80 dark:border-night-border p-5 space-y-3 shadow-sm">
                    <div class="flex items-center justify-between gap-2">
                        <h2 class="text-xl font-extrabold text-slate-900 dark:text-white">مراجعة اليوم</h2>
                        <span class="px-3 py-1 rounded-full bg-goldsoft-100 dark:bg-goldsoft-600/20 text-goldsoft-600 dark:text-goldsoft-400 text-sm font-bold">مستحق: ${dueItems.length}</span>
                    </div>
                    ${todayTask ? `<p class="text-base font-bold text-slate-800 dark:text-slate-200">${todayTask}</p>` : (planStatus.state !== 'during' ? `<p class="text-sm text-slate-500 dark:text-slate-400">${planStatusMessage(planStatus)}</p>` : '')}
                    ${shownDue.length ? `<div class="space-y-2.5">${shownDue.map(retItemHtml).join('')}</div>${dueItems.length > shownDue.length ? `<p class="text-sm text-slate-500 dark:text-slate-400">و${dueItems.length - shownDue.length} مواضع أخرى مستحقة في «كل مواضع دفتر التثبيت» بالأسفل.</p>` : ''}` : (state.retentionItems.length === 0 ? retEmptyStateHtml() : '<p class="text-sm text-slate-500 dark:text-slate-400">لا توجد مواضع مستحقة للمراجعة اليوم، بارك الله فيك.</p>')}
                </div>

                <!-- مخطط المراجعة -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-4">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <h2 class="text-xl font-extrabold text-slate-900 dark:text-white">مخطط المراجعة المكثفة وخريطة الإتقان</h2>
                            <p class="text-xs text-slate-500 dark:text-slate-400">اختر مسارك وتابع إتقان الأجزاء الثلاثين مع ميزان الإتقان الذاتي.</p>
                        </div>
                        <span class="px-3.5 py-1.5 rounded-xl bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-200 text-xs font-extrabold">
                            الورد المقترح: ${partsPerDay} جزء يومياً
                        </span>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        ${[['60', 'التأسيس (60 يوماً)'], ['30', 'المتوازن (30 يوماً)'], ['15', 'الإنعاش (15 يوماً)'], ['custom', 'مسار مخصص']].map(([k, lbl]) => `
                            <button onclick="setReviewPlan('${k}')" class="px-3.5 py-2 rounded-xl text-xs font-bold ${state.reviewPlan === k ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-night-soft text-slate-600 dark:text-slate-300'}">${lbl}</button>
                        `).join('')}
                        ${state.reviewPlan === 'custom' ? `<input type="number" min="1" max="120" value="${state.customPlanDays}" onchange="setCustomPlanDays(this.value)" class="w-24 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs font-bold">` : ''}
                    </div>

                    <!-- خريطة إتقان الأجزاء الثلاثين -->
                    <div class="grid grid-cols-5 sm:grid-cols-10 gap-2 pt-2">
                        ${Array.from({ length: 30 }, (_, i) => {
                            const j = i + 1;
                            const st = state.juzStatus[j] || {};
                            const openNotes = state.retentionItems.filter(x => Number(x.juz) === j && x.stage < 4).length;
                            let cls = 'bg-slate-100 dark:bg-night-soft text-slate-600 dark:text-slate-300 border-slate-200 dark:border-night-border';
                            if (st.reviewed && openNotes === 0) cls = 'bg-brand-100 dark:bg-brand-900/40 text-brand-800 dark:text-brand-200 border-brand-300 dark:border-brand-700';
                            else if (openNotes > 0) cls = 'bg-goldsoft-100 dark:bg-goldsoft-600/20 text-goldsoft-600 dark:text-goldsoft-400 border-goldsoft-300';
                            return `
                            <button onclick="openJuzScorePrompt(${j})" class="p-2 rounded-xl border text-center transition-transform hover:scale-105 ${cls}">
                                <div class="text-xs font-extrabold">ج ${j}</div>
                                <div class="text-[10px] opacity-80">${st.score !== undefined ? st.score + '%' : (openNotes ? openNotes + ' تنبيه' : '—')}</div>
                            </button>`;
                        }).join('')}
                    </div>

                    <!-- حاسبة ميزان الإتقان الذاتي السريعة -->
                    <div class="p-4 rounded-xl bg-slate-50 dark:bg-night-soft border border-slate-200/70 dark:border-night-border grid sm:grid-cols-4 gap-3 items-end">
                        <div>
                            <label for="eval-juz" class="block text-xs font-bold mb-1">رقم الجزء</label>
                            <select id="eval-juz" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-night-border bg-white dark:bg-night-card text-xs font-bold">
                                ${Array.from({ length: 30 }, (_, i) => `<option value="${i + 1}">الجزء ${i + 1}</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label for="eval-hifz" class="block text-xs font-bold mb-1">أخطاء الحفظ (درجة كاملة)</label>
                            <input id="eval-hifz" type="number" min="0" value="0" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-night-border bg-white dark:bg-night-card text-xs font-bold">
                        </div>
                        <div>
                            <label for="eval-tashkeel" class="block text-xs font-bold mb-1">أخطاء التشكيل (نصف درجة)</label>
                            <input id="eval-tashkeel" type="number" min="0" value="0" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-night-border bg-white dark:bg-night-card text-xs font-bold">
                        </div>
                        <button onclick="saveJuzEvaluation()" class="py-2 px-4 rounded-xl bg-skysoft-600 hover:bg-skysoft-500 text-white font-bold text-xs">حفظ تقييم الجزء</button>
                    </div>
                </div>

                <!-- دفتر التثبيت الذكي (التكرار المتباعد) -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-4">
                    <div class="flex items-center justify-between">
                        <div>
                            <h3 class="font-extrabold text-lg text-slate-900 dark:text-white">دفتر التثبيت الذكي (التكرار المتباعد)</h3>
                            <p class="text-xs text-slate-500 dark:text-slate-400">كل موضع ينتقل عبر 4 مراحل تلقائية ويظهر في بطاقة ليلته في رمضان.</p>
                        </div>
                        <span class="px-3 py-1 rounded-full bg-goldsoft-100 dark:bg-goldsoft-600/20 text-goldsoft-600 dark:text-goldsoft-400 text-xs font-bold">مستحق اليوم: ${dueItems.length}</span>
                    </div>

                    <!-- نموذج الإضافة السريعة -->
                    <form onsubmit="event.preventDefault(); addRetentionItem();" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 bg-slate-50 dark:bg-night-soft p-3.5 rounded-xl border border-slate-200/60 dark:border-night-border" novalidate>
                        <div class="min-w-0"><label for="ret-juz" class="block text-sm font-bold mb-1">الجزء</label>
                        <select id="ret-juz" data-surah-target="ret-surah" class="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-night-border bg-white dark:bg-night-card text-sm font-bold">
                            ${Array.from({ length: 30 }, (_, i) => `<option value="${i + 1}">الجزء ${i + 1}</option>`).join('')}
                        </select></div>
                        <div class="min-w-0"><label for="ret-surah" class="block text-sm font-bold mb-1">السورة</label>
                        ${retPicker.surah}</div>
                        <div class="min-w-0"><label for="ret-ayah" class="block text-sm font-bold mb-1">الآية</label>
                        ${retPicker.ayah}</div>
                        <div class="min-w-0"><label for="ret-cat" class="block text-sm font-bold mb-1">نوع الموضع</label>
                        <select id="ret-cat" class="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-night-border bg-white dark:bg-night-card text-sm font-bold">
                            <option value="hifz">تفلّت حفظ</option>
                            <option value="tashkeel">ضبط وتشكيل</option>
                            <option value="mutashabihat">متشابهات لفظية</option>
                            <option value="waqf">وقف ونَفَس</option>
                        </select></div>
                        <div class="min-w-0"><label for="ret-hint" class="block text-sm font-bold mb-1">الضابط الذهني</label>
                        <input id="ret-hint" type="text" placeholder="الموضع المشابه أو طريقة التذكّر" class="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-night-border bg-white dark:bg-night-card text-sm"></div>
                        <div class="min-w-0 flex items-end"><button type="submit" class="w-full min-h-[44px] px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-base">إضافة للتثبيت +</button></div>
                        <p id="ret-error" role="alert" class="sm:col-span-2 xl:col-span-3 text-sm font-bold text-rose-600 dark:text-rose-300 hidden"></p>
                    </form>

                    <!-- قائمة المواضع المسجلة -->
                    <div class="space-y-2.5">
                        ${state.retentionItems.length === 0 ? retEmptyStateHtml() : state.retentionItems.map(retItemHtml).join('')}
                    </div>
                </div>

                <!-- ركن المتشابهات بالعرض المتقابل -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-3">
                    <h3 class="font-extrabold text-lg text-slate-900 dark:text-white">ركن المتشابهات اللفظية (العرض المتقابل)</h3>
                    ${mutashabihat.length === 0 ? '<p class="text-xs text-slate-400">أضف ملاحظة بتصنيف «متشابهات لفظية» لتظهر هنا للمقارنة السريعة.</p>' : `
                        <div class="grid sm:grid-cols-2 gap-3">
                            ${mutashabihat.map(m => `
                                <div class="p-3.5 rounded-xl bg-skysoft-50/70 dark:bg-night-soft border border-skysoft-200/70 dark:border-night-border">
                                    <div class="flex justify-between text-xs font-extrabold text-skysoft-600 dark:text-skysoft-100 mb-1">
                                        <span>الجزء ${m.juz} — ${esc(m.surah)} ${esc(m.ayah)}</span>
                                        <span>${esc(m.compare || 'متشابه')}</span>
                                    </div>
                                    <p class="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">${esc(m.hint)}</p>
                                    <div data-za-ret="${esc(m.id)}" class="mt-2"></div>
                                </div>
                            `).join('')}
                        </div>
                    `}
                </div>
            </div>`;
        }

        function setReviewPlan(p) { state.reviewPlan = p; saveState(); renderApp(); }
        function setCustomPlanDays(v) { state.customPlanDays = Math.max(1, parseInt(v, 10) || 30); saveState(); renderApp(); }
        function openJuzScorePrompt(j) {
            const sel = document.getElementById('eval-juz');
            if (sel) { sel.value = j; sel.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
            state.reviewFocusJuz = j; saveState(); renderApp(); scrollToFocus('juz-focus');
        }
        function saveJuzEvaluation() {
            const j = parseInt(document.getElementById('eval-juz').value, 10);
            const h = parseInt(document.getElementById('eval-hifz').value, 10) || 0;
            const t = parseInt(document.getElementById('eval-tashkeel').value, 10) || 0;
            const score = Math.max(0, Math.round((100 - (h * 1) - (t * 0.5)) * 10) / 10);
            state.juzStatus[j] = { ...(state.juzStatus[j] || {}), score, reviewed: true, lastReviewed: todayKey() };
            autoCompleteTask('t1');
            saveState();
            renderApp();
            showToast(`تم حفظ تقييم الجزء ${j} بنسبة ${score}%`);
        }
        function addRetentionItem(prefillJuz) {
            const juz = prefillJuz || parseInt(document.getElementById('ret-juz').value, 10);
            const s = Number(document.getElementById('ret-surah')?.value || 0);
            const surah = s ? QURAN_SURAHS[s - 1] : '';
            const ayah = document.getElementById('ret-ayah')?.value || '';
            const category = document.getElementById('ret-cat')?.value || 'hifz';
            const hint = (document.getElementById('ret-hint')?.value || '').trim();
            if (!surah || !hint) {
                const err = document.getElementById('ret-error');
                const msg = !surah && !hint ? 'اختر السورة والآية، ثم اكتب الضابط الذهني.' : (!surah ? 'اختر السورة من القائمة.' : 'اكتب الضابط الذهني أو الموضع المشابه.');
                if (err) { err.textContent = msg; err.classList.remove('hidden'); }
                const f = document.getElementById(!surah ? 'ret-surah' : 'ret-hint'); if (f) f.focus();
                return;
            }
            state.retentionItems.unshift({
                id: 'ret_' + Date.now(),
                juz, surah, ayah, category, hint, stage: 1, nextDate: todayKey()
            });
            saveState();
            scheduleTelemetrySync();
            renderApp();
            showToast('تمت إضافة الموضع إلى دفتر التثبيت الذكي');
        }
        function reviewRetentionItem(id, mastered) {
            const item = state.retentionItems.find(i => i.id === id);
            if (!item) return;
            const intervals = { 1: 1, 2: 3, 3: 7, 4: 15 };
            if (mastered) {
                item.stage = Math.min(4, item.stage + 1);
                const d = new Date();
                d.setDate(d.getDate() + intervals[item.stage]);
                item.nextDate = localIso(d);
                showToast(`أحسنت! انتقل الموضع للمرحلة ${item.stage}`);
            } else {
                item.stage = 1;
                item.nextDate = todayKey();
                showToast('أُعيد الموضع للمرحلة الأولى لمزيد من التثبيت', 'warn');
            }
            if (mastered && !state.retentionItems.some(i => i.nextDate <= todayKey())) autoCompleteTask(state.phase === 'ramadan' ? 't1' : 't2');
            saveState();
            renderApp();
        }
        let lastDeletedRet = null;
        function deleteRetentionItem(id) {
            const idx = state.retentionItems.findIndex(i => i.id === id);
            if (idx < 0) return;
            lastDeletedRet = { item: state.retentionItems[idx], idx };
            state.retentionItems.splice(idx, 1);
            saveState();
            renderApp();
            showToast('تم حذف الموضع', 'success', { label: 'تراجع', fn: undoDeleteRetention });
        }
        function undoDeleteRetention() {
            if (!lastDeletedRet) return;
            state.retentionItems.splice(Math.min(lastDeletedRet.idx, state.retentionItems.length), 0, lastDeletedRet.item);
            lastDeletedRet = null;
            saveState(); renderApp();
            showToast('تم استرجاع الموضع');
        }
