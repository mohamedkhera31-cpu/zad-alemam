        /* ---------- الصفحة 4: ليالي رمضان والتهجد وتنشيط المسجد ---------- */
        function renderRamadanPage() {
            return `
            <div class="space-y-5 fade-in">
                <!-- شريط التبويبات الفرعية -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-1.5 grid grid-cols-3 gap-1.5">
                    ${[
                        ['nights', 'التراويح'],
                        ['tahajjud', 'التهجد'],
                        ['mosque', 'أنشطة المسجد']
                    ].map(([k, lbl]) => `
                        <button onclick="setRamadanSubTab('${k}')" aria-pressed="${state.ramadanSubTab === k}" class="min-w-0 px-1 py-2 rounded-xl text-sm font-bold transition-all ${state.ramadanSubTab === k ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 dark:bg-night-soft text-slate-600 dark:text-slate-300'}">${lbl}</button>
                    `).join('')}
                </div>

                ${state.ramadanSubTab === 'nights' ? renderRamadanNightsTab() : ''}
                ${state.ramadanSubTab === 'tahajjud' ? renderTahajjudTab() : ''}
                ${state.ramadanSubTab === 'mosque' ? renderMosqueTab() : ''}
            </div>`;
        }

        function setRamadanSubTab(tab) { state.ramadanSubTab = tab; saveState(); renderApp(); }

        function renderRamadanNightsTab() {
            const total = nightsTotal();
            const cur = getCurrentNight();
            const n = Math.min(total, Math.max(1, state.selectedNight || cur));
            const data = NIGHTS_DATA[n];
            const nightAlerts = state.retentionItems.filter(i => Number(i.juz) === n);

            return `
            <div class="space-y-4">
                <!-- رقم الليلة ومقدار القراءة والتنقل -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-4 space-y-3 text-center">
                    <p class="font-extrabold text-sm text-slate-500 dark:text-slate-400">الليلة ${n} من ${total}${n === cur ? (' <span class="text-brand-700 dark:text-brand-200">· ' + (getSeasonStatus().state === 'after' ? 'آخر ليلة' : 'ليلة اليوم') + '</span>') : ''}</p>
                    <h2 class="text-2xl font-extrabold text-slate-900 dark:text-white">الجزء ${n}</h2>
                    ${data && data.surahs ? `<p class="text-base font-bold text-brand-700 dark:text-brand-200 leading-relaxed">مقدار القراءة: ${data.surahs}</p>` : ''}
                    <div class="grid grid-cols-2 gap-2">
                        <button onclick="selectNight(${Math.max(1, n - 1)})" ${n <= 1 ? 'disabled' : ''} class="min-h-[44px] rounded-xl bg-slate-100 dark:bg-night-soft text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40">السابقة</button>
                        <button onclick="selectNight(${Math.min(total, n + 1)})" ${n >= total ? 'disabled' : ''} class="min-h-[44px] rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold disabled:opacity-40">التالية</button>
                    </div>
                </div>
                ${n !== cur ? `<div class="flex flex-wrap items-center justify-between gap-2 bg-goldsoft-50 dark:bg-night-card border border-goldsoft-200 dark:border-goldsoft-600/30 rounded-2xl p-3">
                    <p class="text-sm text-slate-700 dark:text-slate-200">تتصفح الليلة ${n}، وليلة اليوم هي <strong>الليلة ${cur}</strong>.</p>
                    <button onclick="selectNight(${cur})" class="min-h-[44px] px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold">العودة إلى ليلة اليوم</button>
                </div>` : ''}
                <!-- البحث وشبكة الليالي الثلاثين -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-4 space-y-3">
                    <div class="flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
                        <div class="flex flex-wrap items-center gap-2">
                            <h3 class="font-extrabold text-base text-slate-900 dark:text-white">اختر الليلة والجزء (${Object.keys(NIGHTS_DATA).length} / 30 جزءاً — الأخلاق المطبّقة: ${Object.values(state.ethicsDone || {}).filter(Boolean).length} / 30)</h3>
                            <label class="cursor-pointer px-2.5 py-1 rounded-lg bg-skysoft-50 hover:bg-skysoft-100 dark:bg-skysoft-600/20 text-skysoft-600 dark:text-skysoft-100 border border-skysoft-200 dark:border-skysoft-600/40 text-[11px] font-bold">
                                + استيراد ملفات أجزاء (JSON)
                                <input type="file" accept=".json" multiple onchange="handleLocalBatchFiles(event)" class="hidden">
                            </label>
                        </div>
                        <input aria-label="ابحث برقم الجزء أو السورة (مثال: المائدة، 6)" id="night-search" oninput="filterNightsGrid(this.value)" type="text" placeholder="ابحث برقم الجزء أو السورة (مثال: المائدة، 6)..." class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs sm:w-72 focus:outline-none focus:ring-2 focus:ring-brand-500">
                    </div>
                    <div id="nights-grid" class="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                        ${Array.from({ length: 30 }, (_, i) => {
                            const num = i + 1;
                            const hasFull = !!NIGHTS_DATA[num];
                            const active = num === n;
                            const surahMeta = hasFull ? NIGHTS_DATA[num].surahs : '';
                            return `
                            <button data-search="${num} ${surahMeta}" onclick="selectNight(${num})" class="p-2 rounded-xl text-xs font-extrabold border transition-all ${active ? 'bg-brand-600 text-white border-brand-600 shadow-sm' : (hasFull ? 'bg-brand-50/70 dark:bg-brand-900/20 text-brand-800 dark:text-brand-200 border-brand-200 dark:border-brand-700/40' : 'bg-slate-50 dark:bg-night-soft text-slate-500 dark:text-slate-400 border-slate-200 dark:border-night-border')}">
                                ليلة ${num}
                            </button>`;
                        }).join('')}
                    </div>
                </div>

                ${renderNightPrepPanel(n, data, nightAlerts)}

                <div class="grid grid-cols-2 gap-2">
                    <button type="button" onclick="openDeliveryModal(${n})" class="min-h-[44px] rounded-xl border border-slate-200 dark:border-night-border bg-white dark:bg-night-card text-sm font-bold">وضع المحراب</button>
                    <button type="button" onclick="openPrintNight(${n})" class="min-h-[44px] rounded-xl border border-slate-200 dark:border-night-border bg-white dark:bg-night-card text-sm font-bold">طباعة / تحميل PDF</button>
                </div>

                ${data && state.quickPrep ? '' : renderNightGroups(n, data, nightAlerts)}
            </div>`;
        }

        /* ---------- المجموعات القابلة للطي (الإفصاح المتدرج) ---------- */
        function nightGroup(id, title, hint, body) {
            const open = !!(state.openGroups && state.openGroups[id]);
            return `<details class="night-group bg-white dark:bg-night-card border border-slate-200/80 dark:border-night-border rounded-2xl" data-group="${id}" ${open ? 'open' : ''} ontoggle="saveNightGroup(this)">
                <summary onclick="onNightGroupClick(this)"><span class="night-group-title"><strong>${title}</strong><small>${hint}</small></span><i class="night-group-chev" aria-hidden="true">▾</i></summary>
                <div class="night-group-body">${body}</div>
            </details>`;
        }
        function saveNightGroup(det) {
            if (!state.openGroups) state.openGroups = {};
            const id = det.dataset.group;
            if (!!state.openGroups[id] !== det.open) { state.openGroups[id] = det.open; saveState(); }
        }
        // عند الفتح: نبدأ من عنوان القسم. عند الإغلاق: لا يضيع موضع القارئ
        function onNightGroupClick(summary) {
            setTimeout(() => {
                const det = summary.parentElement;
                if (!det.isConnected) return;
                if (det.open || summary.getBoundingClientRect().top < 0) summary.scrollIntoView({ block: 'start', behavior: det.open ? 'smooth' : 'auto' });
            }, 0);
        }
        function openNightGroup(id) {
            const det = document.querySelector('.night-group[data-group="' + id + '"]');
            if (det) det.open = true;
            return det;
        }

        function renderAlertsBox(n, nightAlerts) {
            const quick = quranPicker({ surahId: 'quick-ret-surah', ayahId: 'quick-ret-ayah', ranges: QURAN_JUZ[n - 1], surahPlaceholder: 'اختر السورة', ayahPlaceholder: 'الآية (اختياري)',
                cls: 'min-w-0 px-3 py-2 rounded-xl border border-goldsoft-200 dark:border-night-border bg-white dark:bg-night-soft text-sm font-bold' });
            return `
        <!-- صندوق تنبيهات دفتر التثبيت المرتبط تلقائياً -->
        <div class="bg-goldsoft-50 dark:bg-night-card border border-goldsoft-200 dark:border-goldsoft-600/40 rounded-2xl p-4 space-y-3">
            <div class="flex items-center justify-between gap-2">
                <h4 class="font-extrabold text-sm text-goldsoft-600 dark:text-goldsoft-400">تنبيهاتك الخاصة لليلة ${n} (مجلوبة تلقائياً من دفتر التثبيت)</h4>
                <span class="text-xs font-bold text-slate-500">${nightAlerts.length} تنبيه</span>
            </div>
            ${nightAlerts.length > 0 ? `
                <div class="space-y-1.5">
                    ${nightAlerts.map(a => `<div class="p-2.5 rounded-xl bg-white/80 dark:bg-night-soft text-xs space-y-1.5"><p><strong>${esc(a.surah)}${a.ayah ? ' ' + esc(a.ayah) : ''}:</strong> ${esc(a.hint)}${a.category === 'mutashabihat' ? ' <span class="font-bold text-skysoft-600 dark:text-skysoft-100">· متشابهات</span>' : ''}</p><div data-za-ret="${esc(a.id)}"></div></div>`).join('')}
                </div>
            ` : '<p class="text-xs text-slate-500 dark:text-slate-400">لا توجد مواضع متفلتة مسجلة لهذا الجزء حتى الآن.</p>'}
            <div class="flex flex-col sm:flex-row gap-2 pt-1">
                ${quick.surah}
                ${quick.ayah}
                <input aria-label="أضف تنبيهاً سريعاً لهذا الجزء" id="quick-ret-hint" type="text" placeholder="أضف تنبيهاً سريعاً لهذا الجزء..." class="flex-1 px-3 py-2 rounded-xl border border-goldsoft-200 dark:border-night-border bg-white dark:bg-night-soft text-xs">
                <button onclick="addQuickNightAlert(${n})" class="px-4 py-2 rounded-xl bg-goldsoft-600 hover:bg-goldsoft-500 text-white text-xs font-bold">إضافة تنبيه +</button>
            </div>
        </div>`;
        }

        function renderNightGroups(n, data, nightAlerts) {
            const fScale = state.nightFontScale || 'md';
            const sizeBtn = (k, lbl) => `<button type="button" onclick="setNightFontScale('${k}')" class="min-h-[44px] min-w-[44px] rounded-lg text-sm font-bold ${fScale === k ? 'bg-white dark:bg-night-card text-brand-700 dark:text-brand-200 shadow-sm' : 'text-slate-500'}">${lbl}</button>`;
            const read = `<div class="flex items-center justify-between gap-2">
                    <span class="text-sm font-bold text-slate-600 dark:text-slate-300">حجم خط القراءة</span>
                    <div class="flex items-center bg-slate-100 dark:bg-night-soft rounded-xl p-0.5">${sizeBtn('sm', 'أ-')}${sizeBtn('md', 'أ')}${sizeBtn('lg', 'أ+')}</div>
                </div>${renderAlertsBox(n, nightAlerts)}`;
            const card = data ? renderFullNightCard(data) : null;
            const note = `<textarea aria-label="دوّن هنا فوائدك أو خاطرتك الخاصة للجزء" onchange="saveCustomNightNote(${n}, this.value)" rows="4" placeholder="دوّن هنا فوائدك أو خاطرتك الخاصة للجزء ${n}..." class="w-full p-3.5 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">${esc(state.customNightNotes[n] || '')}</textarea>
                <p class="text-xs text-slate-500 dark:text-slate-400">ملاحظاتك محفوظة على جهازك، ولا تُشارك ولا تُطبع إلا باختيارك.</p>`;
            const wrap = (html) => `<div class="space-y-4 night-scale-${fScale}">${html}</div>`;
            return `<div class="space-y-3">
                ${nightGroup('read', 'القراءة والمراجعة', 'تنبيهات دفتر التثبيت والمتشابهات وتسجيل مواضع الخطأ', wrap(read))}
                ${card && card.tafsir ? nightGroup('tafsir', 'التفسير والتدبر', 'المقاطع الموضوعية، غريب الألفاظ، أسباب النزول، مواطن التدبر', wrap(card.tafsir)) : ''}
                ${card && card.khutbah ? nightGroup('khutbah', 'الخاطرة والمسابقة', 'كلمة للمصلين وأسئلة جاهزة', wrap(card.khutbah)) : ''}
                ${card && card.ethic ? nightGroup('ethic', 'خُلُق الليلة', 'من آداب حملة القرآن', wrap(card.ethic)) : ''}
                ${nightGroup('after', 'ملاحظات ما بعد الصلاة', 'ملاحظاتك الخاصة لهذه الليلة', wrap(note))}
            </div>`;
        }

        /* ---------- تحضير الليلة: ثلاث مجموعات (قبل الصلاة / المسجد / بعدها) + وضع التحضير السريع ---------- */
        const NIGHT_PREP_GROUPS = [
            { id: 'before', title: 'قبل الصلاة', jumps: [['التفسير', 'التفسير'], ['غريب الألفاظ', 'غريب'], ['أسباب النزول', 'أسباب']] },
            { id: 'mosque', title: 'تحضير المسجد', jumps: [['الخاطرة', 'خاطرة'], ['مسابقة الليلة', 'مسابقة'], ['خُلُق الليلة', 'خُلُق الليلة']] }
        ];
        function isNightPrepDone(n, g) { return !!(state.nightPrep && state.nightPrep[n] && state.nightPrep[n][g]); }
        function toggleNightPrep(n, g) {
            if (!state.nightPrep) state.nightPrep = {};
            if (!state.nightPrep[n]) state.nightPrep[n] = {};
            state.nightPrep[n][g] = !state.nightPrep[n][g];
            saveState(); renderApp();
        }
        function setQuickPrep(on) { state.quickPrep = !!on; saveState(); renderApp(); }
        // ينتقل إلى أول عنوان داخل بطاقة الليلة يحوي النص (يفتح الأقسام القابلة للطي المحيطة)
        function jumpNight(text) {
            if (state.quickPrep) { state.quickPrep = false; saveState(); renderApp(); }
            const h = Array.from(document.querySelectorAll('#app-content [class*="night-scale-"] h4, #app-content [class*="night-scale-"] span')).find(e => e.textContent.includes(text));
            if (!h) { showToast('هذا القسم غير متاح لهذه الليلة', 'warn'); return; }
            let d = h.closest('details'); while (d) { d.open = true; d = d.parentElement ? d.parentElement.closest('details') : null; }
            h.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }
        function renderNightPrepPanel(n, data, alerts) {
            const doneCount = ['before', 'mosque', 'after'].filter(g => isNightPrepDone(n, g)).length;
            const chk = (g) => `<label class="inline-flex items-center gap-2 min-h-[44px] cursor-pointer text-sm font-bold"><input type="checkbox" ${isNightPrepDone(n, g) ? 'checked' : ''} onchange="toggleNightPrep(${n}, '${g}')" class="w-6 h-6 accent-brand-600"> تمّ</label>`;
            const chip = 'min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-night-soft text-sm font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-night-border';
            const jb = (pairs) => pairs.map(([l, k]) => `<button type="button" onclick="jumpNight('${k}')" class="${chip}">${l}</button>`).join('');
            const grp = (g, extra) => `<div class="py-2 border-t border-slate-100 dark:border-night-border space-y-2">
                <div class="flex items-center justify-between gap-2"><h4 class="font-extrabold text-base text-slate-900 dark:text-white">${g.title}</h4>${chk(g.id)}</div>${extra}</div>`;
            const before = NIGHT_PREP_GROUPS[0], mosque = NIGHT_PREP_GROUPS[1];
            const after = grp({ id: 'after', title: 'بعد الصلاة' }, `<div class="flex flex-wrap gap-2">
                ${data ? `<button type="button" onclick="markMihrabNightDone(${n})" class="min-h-[44px] px-3 rounded-xl bg-brand-600 text-white text-sm font-bold">تسجيل إتمام القراءة</button>` : ''}
                <button type="button" onclick="focusNightError()" class="${chip}">تسجيل موضع خطأ</button>
                <button type="button" onclick="navigateTo('awrad')" class="${chip}">محاسبة النفس</button>
                <button type="button" onclick="selectNight(${Math.min(nightsTotal(), n + 1)})" class="${chip}">الاستعداد لليلة القادمة</button></div>`);
            let quick = '';
            if (state.quickPrep && data) {
                const obj = Array.isArray(data.objectives) ? data.objectives : [];
                const secs = Array.isArray(data.tafsirSections) ? data.tafsirSections : [];
                quick = `<div class="p-4 rounded-2xl border border-brand-200 dark:border-night-border bg-brand-50/60 dark:bg-night-soft space-y-3">
                    <h4 class="font-extrabold text-lg text-slate-900 dark:text-white">ملخص الليلة (من محتوى البطاقة كما هو)</h4>
                    ${secs.length ? `<div><p class="font-bold text-sm mb-1">المقاطع:</p><ul class="space-y-1 text-base">${secs.map(x => `<li><span class="font-bold">${esc(x.range)}</span> — ${esc(x.topic)}</li>`).join('')}</ul></div>` : ''}
                    ${obj.length ? `<div><p class="font-bold text-sm mb-1">مقاصد السور:</p><ul class="space-y-1 text-base">${obj.map(o => `<li><span class="font-bold">${esc(o.surah)}:</span> ${esc(o.text)}</li>`).join('')}</ul></div>` : ''}
                    <p class="text-sm text-slate-600 dark:text-slate-300">${alerts.length ? 'مواضع تحتاج تثبيتاً في هذا الجزء: ' + alerts.length : 'لا مواضع متفلتة مسجلة لهذا الجزء.'}</p>
                    <button type="button" onclick="setQuickPrep(false)" class="min-h-[44px] px-4 rounded-xl bg-brand-600 text-white font-bold">عرض البطاقة الكاملة</button></div>`;
            }
            return `<div class="space-y-3">
                ${data ? `<button type="button" aria-pressed="${!!state.quickPrep}" onclick="setQuickPrep(${!state.quickPrep})" class="w-full min-h-[48px] px-4 rounded-xl border-2 border-brand-300 dark:border-night-border bg-white dark:bg-night-card text-brand-700 dark:text-brand-200 font-extrabold">${state.quickPrep ? 'إيقاف التحضير السريع' : 'التحضير السريع في 5 دقائق'}</button>` : ''}
                ${quick}
                <div id="night-audio" data-night="${n}"></div>
                <div class="p-4 rounded-2xl border border-slate-200/80 dark:border-night-border bg-white dark:bg-night-card">
                    <h3 class="font-extrabold text-lg text-slate-900 dark:text-white pb-2">تحضير الليلة ${n} <span class="text-sm font-bold text-slate-500">(${doneCount} من 3)</span></h3>
                    ${grp(before, data ? `<div class="flex flex-wrap gap-2">${jb(before.jumps)}</div>` : '<p class="text-sm text-slate-500">لا بطاقة مفصّلة لهذه الليلة بعد.</p>')}
                    ${grp(mosque, data ? `<div class="flex flex-wrap gap-2">${jb(mosque.jumps)}</div>` : '')}
                    ${after}
                </div>
            </div>`;
        }
        function focusNightError() {
            if (state.quickPrep) { state.quickPrep = false; saveState(); renderApp(); }
            openNightGroup('read');
            const f = document.getElementById('quick-ret-surah');
            if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); }
        }

        function renderFullNightCard(d) {
            const customKhutbah = state.customKhutbahs[d.nightNumber] || '';
            const hasKhutbah = !!(d.khutbah && (d.khutbah.shortPoints || d.khutbah.fullPoints));
            const points = hasKhutbah ? (state.khutbahMode === 'short' ? (d.khutbah.shortPoints || []) : (d.khutbah.fullPoints || [])) : [];
            const objectives = Array.isArray(d.objectives) ? d.objectives : [];
            const rareWords = Array.isArray(d.rareWords) ? d.rareWords : [];
            const asbab = Array.isArray(d.asbab) ? d.asbab : [];
            const reflections = Array.isArray(d.reflections) && d.reflections.length
                ? d.reflections
                : ['تلاوة متأنية مع استحضار معاني المقاطع الموضوعية وغريب الألفاظ.'];
            const quiz = Array.isArray(d.quiz) ? d.quiz : [];

            const share = (part, label) => `<button type="button" onclick="openShareDialog(${d.nightNumber}, '${part}')" class="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-night-border text-sm font-bold text-slate-700 dark:text-slate-200" aria-label="مشاركة ${label}">مشاركة</button>`;
            const tafsir = `
                <!-- ترويسة الليلة ومقاصد السور -->
                <div class="space-y-4">
                    <h3 class="text-lg font-extrabold text-brand-700 dark:text-brand-200">${d.title}</h3>

                    ${objectives.length ? `
                    <div class="grid sm:grid-cols-2 gap-3">
                        ${objectives.map(o => `
                            <div class="p-3.5 rounded-xl bg-brand-50/60 dark:bg-night-soft border border-brand-100 dark:border-night-border">
                                <span class="text-xs font-extrabold text-brand-700 dark:text-brand-200 block mb-1">مقصد ${o.surah}</span>
                                <p class="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">${o.text}</p>
                            </div>
                        `).join('')}
                    </div>` : ''}

                    <!-- خلاصة التفسير الميسر -->
                    <div>
                        <div class="flex items-start justify-between gap-2 mb-2">
                        <h4 class="font-extrabold text-sm text-slate-900 dark:text-white">
                            ${d.tafsirSections ? 'المقاطع الموضوعية للتفسير الميسر' : 'خلاصة التفسير الميسر (مجمع الملك فهد وتفسير السعدي)'}
                        </h4>
                        ${share('tafsir', 'ملخص التفسير')}
                        </div>
                        ${d.tafsirSections ? `
                            <div class="space-y-2">
                                ${d.tafsirSections.map((sec, i) => `
                                    <div id="night-sec-${i}" class="night-sec p-3 rounded-xl bg-slate-50 dark:bg-night-soft border border-slate-100 dark:border-night-border">
                                        <div class="flex flex-wrap items-center gap-2 mb-1">
                                            <span class="px-2 py-0.5 rounded-lg bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-200 text-[11px] font-extrabold">${sec.range}</span>
                                            <strong class="text-xs sm:text-sm text-slate-900 dark:text-white">${sec.topic}</strong>
                                            <span data-za-range="${esc(sec.range)}" data-za-night="${d.nightNumber}" data-za-key="${d.nightNumber}-${i}"></span>
                                        </div>
                                        <p class="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">${sec.summary}</p>
                                    </div>
                                `).join('')}
                            </div>
                        ` : `
                            <ul class="list-disc list-inside space-y-1.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                                ${(d.tafsirPoints || []).map(p => `<li>${p}</li>`).join('')}
                            </ul>
                        `}
                    </div>

                    <!-- غريب الكلمات مع بحث سريع -->
                    <div>
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                            <h4 class="font-extrabold text-sm text-slate-900 dark:text-white">غريب الألفاظ (${rareWords.length} كلمة — زاد الحفاظ)</h4>
                            <input aria-label="ابحث سريعاً داخل غريب هذا الجزء" oninput="filterRareWords(this.value)" type="text" placeholder="ابحث سريعاً داخل غريب هذا الجزء..." class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs sm:w-64 focus:outline-none focus:ring-2 focus:ring-brand-500">
                        </div>
                        <div id="rare-words-list" class="grid sm:grid-cols-2 gap-2 max-h-96 overflow-y-auto pr-0.5">
                            ${rareWords.map(w => `
                                <div data-word="${(w.word + ' ' + w.meaning).toLowerCase()}" class="p-2.5 rounded-xl bg-slate-50 dark:bg-night-soft border border-slate-100 dark:border-night-border text-xs leading-relaxed">
                                    <strong class="text-skysoft-600 dark:text-skysoft-100">${w.word}:</strong> ${w.meaning}
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <!-- أسباب النزول الصحيحة ومواطن التدبر -->
                    <div class="grid sm:grid-cols-2 gap-4">
                        <div class="space-y-2">
                            <h4 class="font-extrabold text-sm text-slate-900 dark:text-white">أسباب النزول الصحيحة والحسنة</h4>
                            ${asbab.length ? asbab.map(a => `
                                <div class="p-3 rounded-xl bg-skysoft-50/60 dark:bg-night-soft border border-skysoft-100 dark:border-night-border text-xs space-y-1">
                                    <div class="flex items-center justify-between gap-2">
                                        <strong class="text-skysoft-600 dark:text-skysoft-100">${a.ayah}</strong>
                                        <span class="text-[10px] text-slate-400 font-bold">${a.ref}</span>
                                    </div>
                                    <p class="text-slate-700 dark:text-slate-300 leading-relaxed">${a.text}</p>
                                </div>
                            `).join('') : '<p class="text-xs text-slate-400">لا توجد أسباب نزول مسجلة لهذا الجزء.</p>'}
                        </div>
                        <div class="space-y-2">
                            <div class="flex items-center justify-between gap-2"><h4 class="font-extrabold text-sm text-slate-900 dark:text-white">مواطن التدبر والتأني في التلاوة</h4>${share('reflections', 'مواطن التدبر')}</div>
                            <ul class="space-y-2">
                                ${reflections.map(r => `
                                    <li class="p-3 rounded-xl bg-goldsoft-50/60 dark:bg-night-soft border border-goldsoft-200/60 dark:border-night-border text-xs text-slate-700 dark:text-slate-300 leading-relaxed">✦ ${r}</li>
                                `).join('')}
                            </ul>
                        </div>
                    </div>
                </div>`;

            const ethic = `
                <!-- خُلُق الليلة من التبيان في آداب حملة القرآن -->
                ${IMAM_ETHICS_30[d.nightNumber] ? (() => {
                    const eth = IMAM_ETHICS_30[d.nightNumber];
                    const ethDone = !!(state.ethicsDone && state.ethicsDone[d.nightNumber]);
                    return `
                <div class="bg-gradient-to-br from-goldsoft-50/90 via-white to-brand-50/60 dark:from-night-card dark:via-night-card dark:to-night-soft rounded-2xl border ${ethDone ? 'border-brand-400 dark:border-brand-600' : 'border-goldsoft-200 dark:border-goldsoft-600/40'} p-5 space-y-3.5 shadow-sm">
                    <div class="flex flex-wrap items-start justify-between gap-2">
                        <div>
                            <span class="inline-flex items-center gap-1 text-xs font-extrabold text-goldsoft-600 dark:text-goldsoft-400">✦ خُلُق الليلة ${d.nightNumber} — ينتهجه الإمام (من «التبيان» للنووي)</span>
                            <h4 class="font-extrabold text-lg text-slate-900 dark:text-white mt-0.5">${eth.title}</h4>
                        </div>
                        <span class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/80 dark:bg-night-soft text-slate-600 dark:text-slate-300 border border-goldsoft-200/80 dark:border-night-border">${eth.source}</span>
                        ${share('ethic', 'خُلُق الليلة')}
                    </div>
                    <blockquote class="font-quran p-3.5 rounded-xl bg-white/90 dark:bg-night-soft border-r-4 border-brand-500 text-slate-800 dark:text-slate-100 text-base sm:text-lg leading-loose">${eth.quote}</blockquote>
                    <p class="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">${eth.meaning}</p>
                    <div class="grid sm:grid-cols-2 gap-2.5 text-xs">
                        <div class="p-3 rounded-xl bg-white/85 dark:bg-night-soft border border-brand-100 dark:border-night-border">
                            <strong class="block text-brand-700 dark:text-brand-200 mb-1">كيف ينتهجه الإمام في المحراب؟</strong>
                            <p class="text-slate-700 dark:text-slate-300 leading-relaxed">${eth.practiceMihrab}</p>
                        </div>
                        <div class="p-3 rounded-xl bg-white/85 dark:bg-night-soft border border-skysoft-100 dark:border-night-border">
                            <strong class="block text-skysoft-600 dark:text-skysoft-100 mb-1">في يومك ومع الناس:</strong>
                            <p class="text-slate-700 dark:text-slate-300 leading-relaxed">${eth.practiceLife}</p>
                        </div>
                    </div>
                    <button onclick="toggleNightEthic(${d.nightNumber})" class="w-full py-2.5 rounded-xl font-extrabold text-xs transition-colors ${ethDone ? 'bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200 border border-brand-300 dark:border-brand-700' : 'bg-goldsoft-600 hover:bg-goldsoft-500 text-white shadow-sm'}">
                        ${ethDone ? 'جاهدتُ نفسي على هذا الخُلق اليوم ✓ (تقبّل الله منك)' : 'تحديد: جاهدتُ نفسي على هذا الخُلق اليوم ✓'}
                    </button>
                </div>`;
                })() : ''}`;

            const khutbah = `
                <!-- خاطرة التراويح الجاهزة -->
                ${hasKhutbah ? `
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <span class="text-xs font-bold text-brand-600 dark:text-brand-200">خاطرة التراويح الجاهزة</span>
                            <h4 class="font-extrabold text-lg text-slate-900 dark:text-white">${d.khutbah.title}</h4>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            ${share('khutbah', 'الخاطرة')}
                            <button onclick="setKhutbahMode('short')" class="px-3 py-1.5 rounded-xl text-xs font-bold ${state.khutbahMode === 'short' ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-night-soft'}">خاطفة (دقيقتان)</button>
                            <button onclick="setKhutbahMode('full')" class="px-3 py-1.5 rounded-xl text-xs font-bold ${state.khutbahMode === 'full' ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-night-soft'}">كاملة (5 دقائق)</button>
                            <button onclick="openDeliveryModal(${d.nightNumber})" class="px-3.5 py-1.5 rounded-xl bg-skysoft-600 hover:bg-skysoft-500 text-white text-xs font-bold">وضع الإلقاء في المحراب</button>
                        </div>
                    </div>
                    <p class="font-quran p-4 rounded-xl bg-brand-50 dark:bg-brand-900/20 text-brand-800 dark:text-brand-200 font-bold text-center text-lg sm:text-xl leading-loose">${d.khutbah.ayah}</p>
                    <ul class="list-disc list-inside space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                        ${points.map(p => `<li>${p}</li>`).join('')}
                    </ul>
                    <p class="text-xs font-bold text-goldsoft-600 dark:text-goldsoft-400">الخاتمة: ${d.khutbah.dua}</p>
                    <textarea aria-label="أضف تعديلك أو نقطتك الخاصة على خاطرة هذه الليلة" onchange="saveCustomKhutbah(${d.nightNumber}, this.value)" rows="2" placeholder="أضف تعديلك أو نقطتك الخاصة على خاطرة هذه الليلة..." class="w-full p-3 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs">${esc(customKhutbah)}</textarea>
                </div>` : ''}

                <!-- بنك مسابقة الليلة -->
                ${quiz.length ? `
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <h4 class="font-extrabold text-lg text-slate-900 dark:text-white">بنك مسابقة الليلة ${d.nightNumber}</h4>
                        <div class="flex flex-wrap gap-2">
                            ${share('quiz', 'أسئلة المسابقة')}
                            <button onclick="copyNightQuiz(${d.nightNumber})" class="px-3.5 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-200 text-xs font-bold border border-brand-200 dark:border-brand-700/50">نسخ جاهز للمشاركة</button>
                            <button onclick="printNightQuiz(${d.nightNumber})" class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-night-soft text-slate-700 dark:text-slate-200 text-xs font-bold">تجهيز للطباعة</button>
                        </div>
                    </div>
                    <div class="space-y-2.5">
                        ${quiz.map((q, idx) => `
                            <div class="p-3.5 rounded-xl border border-slate-200/70 dark:border-night-border bg-slate-50/50 dark:bg-night-soft/50">
                                <div class="flex items-center justify-between gap-2 mb-1">
                                    <span class="px-2 py-0.5 rounded-lg bg-skysoft-100 dark:bg-skysoft-600/20 text-skysoft-600 dark:text-skysoft-100 text-[11px] font-bold">سؤال ${q.level}</span>
                                    <span class="text-[11px] text-slate-400">${q.ref}</span>
                                </div>
                                <p class="font-bold text-sm text-slate-900 dark:text-white mb-2">${q.q}</p>
                                <button onclick="document.getElementById('ans_${d.nightNumber}_${idx}').classList.toggle('hidden')" class="text-xs font-bold text-brand-600 dark:text-brand-200 hover:underline">إظهار / إخفاء الإجابة النموذجية</button>
                                <p id="ans_${d.nightNumber}_${idx}" class="hidden mt-2 p-2.5 rounded-lg bg-brand-50 dark:bg-brand-900/30 text-brand-800 dark:text-brand-200 text-xs font-bold">${q.a}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>` : ''}`;
            return { tafsir, ethic: IMAM_ETHICS_30[d.nightNumber] ? ethic : '', khutbah: (hasKhutbah || quiz.length) ? khutbah : '' };
        }

        function renderTahajjudTab() {
            return `
            <div class="space-y-4">
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-3">
                    <h3 class="font-extrabold text-lg text-slate-900 dark:text-white">مخطط ورد التهجد المرن (بما تيسّر)</h3>
                    <div class="flex gap-2">
                        <input aria-label="أضف سورة أو مقطعاً لورد التهجد الليلة" id="tahajjud-input" type="text" placeholder="أضف سورة أو مقطعاً لورد التهجد الليلة..." class="flex-1 min-w-0 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs">
                        <button onclick="addTahajjudSurah()" class="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">إضافة +</button>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        ${state.tahajjudSurahs.map((s, idx) => `
                            <span class="px-3 py-1.5 rounded-xl bg-brand-50 dark:bg-brand-900/30 text-brand-800 dark:text-brand-200 text-xs font-bold flex items-center gap-2">
                                ${esc(s)} <button aria-label="إغلاق" onclick="removeTahajjudSurah(${idx})" class="text-slate-400 hover:text-rose-500">✕</button>
                            </span>
                        `).join('')}
                    </div>
                </div>

                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-3">
                    <h3 class="font-extrabold text-lg text-slate-900 dark:text-white">خواطر إيمانية قصيرة للعشر الأواخر</h3>
                    <div class="grid sm:grid-cols-3 gap-3">
                        ${TAHAJJUD_KHUTBAHS.map(k => `
                            <div class="p-4 rounded-xl bg-slate-50 dark:bg-night-soft border border-slate-200/70 dark:border-night-border space-y-2">
                                <h4 class="font-extrabold text-sm text-brand-700 dark:text-brand-200">${k.title}</h4>
                                <p class="font-quran text-base font-bold text-slate-800 dark:text-slate-100 leading-relaxed">${k.ayah}</p>
                                <ul class="list-disc list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1">
                                    ${k.points.map(p => `<li>${p}</li>`).join('')}
                                </ul>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-3">
                    <h3 class="font-extrabold text-lg text-slate-900 dark:text-white">جوامع أدعية القنوت المأثورة</h3>
                    <div class="space-y-2.5">
                        ${QUNUT_DUAS.map(d => `
                            <div class="p-4 rounded-xl bg-goldsoft-50/70 dark:bg-night-soft border border-goldsoft-200/70 dark:border-night-border">
                                <h4 class="font-extrabold text-sm text-goldsoft-600 dark:text-goldsoft-400 mb-1">${d.title}</h4>
                                <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-200">${d.text}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>`;
        }

        function renderMosqueTab() {
            return `
            <div class="space-y-4">
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-3">
                    <h3 class="font-extrabold text-lg text-slate-900 dark:text-white">مبادرات تنشيط المسجد واحتواء الناشئة</h3>
                    <div class="space-y-2.5">
                        ${MOSQUE_INITIATIVES.map(m => {
                            const done = !!state.doneInitiatives[m.id];
                            return `
                            <label class="flex items-start gap-3 p-3.5 rounded-xl border ${done ? 'border-brand-300 bg-brand-50/40 dark:bg-brand-900/20' : 'border-slate-200/70 dark:border-night-border'} cursor-pointer">
                                <input type="checkbox" ${done ? 'checked' : ''} onchange="toggleInitiative('${m.id}')" class="mt-1 w-4 h-4 accent-brand-600">
                                <div>
                                    <div class="flex items-center gap-2">
                                        <span class="font-extrabold text-sm">${m.title}</span>
                                        <span class="text-[11px] px-2 py-0.5 rounded-full bg-skysoft-100 dark:bg-skysoft-600/20 text-skysoft-600 dark:text-skysoft-100 font-bold">${m.target}</span>
                                    </div>
                                    <p class="text-xs text-slate-600 dark:text-slate-300 mt-1">${m.desc}</p>
                                </div>
                            </label>`;
                        }).join('')}
                    </div>
                </div>

                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-3">
                    <h3 class="font-extrabold text-lg text-slate-900 dark:text-white">رسائل تربوية هادئة جاهزة لمجموعة المسجد</h3>
                    <div class="space-y-3">
                        ${MOSQUE_MESSAGES.map((msg, idx) => `
                            <div class="p-4 rounded-xl bg-slate-50 dark:bg-night-soft border border-slate-200/70 dark:border-night-border space-y-2">
                                <div class="flex items-center justify-between gap-2">
                                    <h4 class="font-extrabold text-sm text-brand-700 dark:text-brand-200">${msg.title}</h4>
                                    <button onclick="copyMosqueMessage(${idx})" class="px-3 py-1 rounded-lg bg-brand-600 text-white text-xs font-bold">نسخ الرسالة</button>
                                </div>
                                <p class="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">${msg.text}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>`;
        }

        function selectNight(n) { state.selectedNight = Math.min(nightsTotal(), Math.max(1, Number(n) || 1)); saveState(); renderApp(); }
        function filterRareWords(q) {
            const val = (q || '').trim().toLowerCase();
            document.querySelectorAll('#rare-words-list > div').forEach(el => {
                el.style.display = !val || (el.dataset.word || '').includes(val) ? '' : 'none';
            });
        }
        function filterNightsGrid(q) {
            const val = q.trim();
            document.querySelectorAll('#nights-grid button').forEach(btn => {
                btn.style.display = !val || btn.dataset.search.includes(val) ? '' : 'none';
            });
        }
        function addQuickNightAlert(juz) {
            const num = Number(document.getElementById('quick-ret-surah')?.value || 0);
            const s = num ? QURAN_SURAHS[num - 1] : '';
            const ayah = document.getElementById('quick-ret-ayah')?.value || '';
            const h = (document.getElementById('quick-ret-hint')?.value || '').trim();
            if (!s || !h) { showToast('اختر السورة واكتب التنبيه أولاً', 'warn'); return; }
            state.retentionItems.unshift({ id: 'ret_' + Date.now(), juz, surah: s, ayah, category: 'hifz', hint: h, stage: 1, nextDate: todayKey() });
            saveState(); renderApp(); showToast('تمت إضافة التنبيه لليلة ولدفتر التثبيت');
        }
        function setKhutbahMode(m) { state.khutbahMode = m; saveState(); renderApp(); }
        function saveCustomKhutbah(n, v) { state.customKhutbahs[n] = v; saveState(); showToast('تم حفظ تعديلك على الخاطرة'); }
        function saveCustomNightNote(n, v) { state.customNightNotes[n] = v; saveState(); showToast('تم حفظ ملاحظتك للجزء'); }
        function copyNightQuiz(n) {
            const d = NIGHTS_DATA[n];
            if (!d) return;
            const txt = `✦ مسابقة ${d.title} ✦\n\n` + d.quiz.map((q, i) => `${i + 1}) [${q.level}] ${q.q}`).join('\n\n') + `\n\nتقبّل الله طاعتكم.`;
            copyTextSafe(txt, 'تم نسخ أسئلة المسابقة جاهزة للمشاركة');
        }
        function printNightQuiz(n) {
            const d = NIGHTS_DATA[n];
            if (!d) return;
            const area = document.getElementById('print-area');
            area.innerHTML = `
                <div dir="rtl" style="font-family: 'Cairo', 'Amiri', sans-serif; padding: 20px;">
                    <h2 style="text-align:center; margin-bottom:10px;">مسابقة ${d.title}</h2>
                    <p style="text-align:center; color:#555; margin-bottom:20px;">السور: ${d.surahs}</p>
                    ${d.quiz.map((q, i) => `<div style="margin-bottom:16px; padding:12px; border:1px solid #ccc; border-radius:8px;"><strong>س${i + 1} (${q.level}):</strong> ${q.q}</div>`).join('')}
                </div>`;
            area.classList.remove('hidden');
            window.print();
            area.classList.add('hidden');
        }
        function addTahajjudSurah() {
            const val = (document.getElementById('tahajjud-input')?.value || '').trim();
            if (!val) return;
            state.tahajjudSurahs.push(val);
            saveState(); renderApp();
        }
        function removeTahajjudSurah(i) { state.tahajjudSurahs.splice(i, 1); saveState(); renderApp(); }
        function toggleInitiative(id) { state.doneInitiatives[id] = !state.doneInitiatives[id]; saveState(); renderApp(); }
        function copyMosqueMessage(i) { copyTextSafe(MOSQUE_MESSAGES[i].text, 'تم نسخ الرسالة التربوية'); }
        function toggleNightEthic(n) {
            if (!state.ethicsDone) state.ethicsDone = {};
            state.ethicsDone[n] = !state.ethicsDone[n];
            saveState();
            renderApp();
            showToast(state.ethicsDone[n] ? 'بارك الله فيك! ثبّتك الله على هذا الخُلق الكريم' : 'تم إلغاء التحديد');
        }
        function markMihrabNightDone(n) {
            // الضغط المتكرر على ليلة سُجّلت (أو أقدم منها) لا يزيد عدّاد الحلقة مرة أخرى
            if (n <= state.mihrabKhatma.completedNights) { showToast('هذه الليلة مسجَّلة من قبل، تقبّل الله منك'); return; }
            state.mihrabKhatma.completedNights = n;
            state.circleStats.totalParts += 1;
            saveState();
            if (window.cloudBridge) window.cloudBridge.incrementCircle({ totalParts: 1 });
            scheduleTelemetrySync();
            openIntentionModal('الحمد لله الذي بنعمته تتم الصالحات.. اللهم تقبّل قيام هذه الليلة خالصاً لوجهك الكريم.');
            renderApp();
        }

        /* ---------- الصفحة 5: الميزان اليومي وساحة تسابق الختمات ---------- */
        function renderAwradPage() {
            const tk = todayKey();
            const log = state.awradLog[tk] || {};
            const awradItems = [
                { id: 'morning', label: 'أذكار الصباح' },
                { id: 'evening', label: 'أذكار المساء' },
                { id: 'sunnah', label: 'السنن الرواتب والضحى' },
                { id: 'secret', label: 'ورد «خلوة السرّ» (عبادة خفية لا يراها أحد)' },
                { id: 'sleep', label: 'أذكار النوم ومحاسبة النفس' }
            ];

            // خريطة الثبات الهادئة لآخر 30 يوماً
            const days30 = Array.from({ length: 30 }, (_, i) => {
                const d = new Date();
                d.setDate(d.getDate() - (29 - i));
                const k = localIso(d);
                const cnt = Object.values(state.awradLog[k] || {}).filter(Boolean).length;
                return { k, cnt };
            });

            return `
            <div class="space-y-5 fade-in">
                <!-- الميزان اليومي الخاص (سري تماماً) -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-4">
                    <div class="flex items-center justify-between">
                        <div>
                            <h2 class="text-xl font-extrabold text-slate-900 dark:text-white">الميزان اليومي الخاص</h2>
                            <p class="text-xs text-slate-500 dark:text-slate-400">سري تماماً بينك وبين الله — محفوظ على جهازك فقط ولا يُشارك مع أحد.</p>
                        </div>
                        <span class="px-3 py-1 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-200 text-xs font-bold">سري تماماً</span>
                    </div>

                    <div class="space-y-2">
                        ${awradItems.map(a => `
                            <label class="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-night-border hover:bg-slate-50 dark:hover:bg-night-soft cursor-pointer">
                                <input type="checkbox" ${log[a.id] ? 'checked' : ''} onchange="toggleAwrad('${a.id}')" class="w-5 h-5 accent-brand-600">
                                <span class="text-sm font-bold ${log[a.id] ? 'text-brand-700 dark:text-brand-200' : 'text-slate-700 dark:text-slate-200'}">${a.label}</span>
                            </label>
                        `).join('')}
                    </div>

                    <!-- نصوص وعدّاد الأذكار المختصر -->
                    <div class="pt-2 space-y-2">
                        <h3 class="font-extrabold text-sm text-slate-800 dark:text-slate-200">عدّاد الأذكار السريع</h3>
                        <div class="grid sm:grid-cols-2 gap-2.5">
                            ${ADHKAR_LIST.map(d => {
                                const cur = state.dhikrCounts[d.id] || 0;
                                return `
                                <div onclick="incrementDhikr('${d.id}', ${d.count})" class="cursor-pointer p-3.5 rounded-xl bg-slate-50 dark:bg-night-soft border border-slate-200/70 dark:border-night-border hover:border-brand-400 transition-colors">
                                    <div class="flex items-center justify-between mb-1">
                                        <span class="font-extrabold text-xs text-brand-700 dark:text-brand-200">${d.title}</span>
                                        <span class="px-2 py-0.5 rounded-lg bg-brand-600 text-white text-xs font-bold">${cur} / ${d.count}</span>
                                    </div>
                                    <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${d.text}</p>
                                </div>`;
                            }).join('')}
                        </div>
                    </div>

                    <!-- خريطة الثبات الهادئة (30 يوماً) -->
                    <div class="pt-2">
                        <div class="flex items-center justify-between mb-2">
                            <span class="text-xs font-extrabold text-slate-700 dark:text-slate-200">خريطة الثبات الهادئة (آخر 30 يوماً)</span>
                            <span class="text-[11px] text-slate-400">أحب الأعمال إلى الله أدومها وإن قلّ</span>
                        </div>
                        <div class="grid grid-cols-10 sm:grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5">
                            ${days30.map(d => {
                                const cls = d.cnt === 0 ? 'bg-slate-100 dark:bg-night-soft' : (d.cnt < 4 ? 'bg-brand-200 dark:bg-brand-800/60' : 'bg-brand-500');
                                return `<div title="${d.k}: ${d.cnt}/5" class="h-5 rounded-md ${cls}"></div>`;
                            }).join('')}
                        </div>
                    </div>
                </div>

                <!-- الفصل الذكي بين ختمة التلاوة وختمة المحراب -->
                <div class="grid sm:grid-cols-2 gap-4">
                    <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-3">
                        <h3 class="font-extrabold text-base text-slate-900 dark:text-white">ختمة التلاوة الشخصية (النهارية)</h3>
                        <p class="text-xs text-slate-500">الأجزاء المنجزة في الختمة الحالية: <strong class="text-brand-600">${state.personalKhatma.completedParts} / 30</strong> — الختمات المكتملة: <strong>${state.personalKhatma.completedKhatmas}</strong></p>
                        <div class="w-full h-2.5 bg-slate-100 dark:bg-night-soft rounded-full overflow-hidden">
                            <div class="h-full bg-brand-600 transition-all" style="width:${(state.personalKhatma.completedParts / 30) * 100}%"></div>
                        </div>
                        <button onclick="addPersonalPart()" class="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs">أتممتُ جزءاً جديداً +</button>
                    </div>

                    <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-3">
                        <h3 class="font-extrabold text-base text-slate-900 dark:text-white">ختمة المحراب (التراويح والتهجد)</h3>
                        <p class="text-xs text-slate-500">الليالي المنجزة في المحراب: <strong class="text-skysoft-600">${state.mihrabKhatma.completedNights} / 30</strong></p>
                        <div class="w-full h-2.5 bg-slate-100 dark:bg-night-soft rounded-full overflow-hidden">
                            <div class="h-full bg-skysoft-600 transition-all" style="width:${(state.mihrabKhatma.completedNights / 30) * 100}%"></div>
                        </div>
                        <button onclick="navigateTo('ramadan')" class="w-full py-2.5 rounded-xl bg-skysoft-600 hover:bg-skysoft-500 text-white font-bold text-xs">الانتقال لبطاقات ليالي رمضان</button>
                    </div>
                </div>

                <!-- ساحة تسابق الختمات الجماعية (المنضبطة بالإخلاص) -->
                <div class="bg-gradient-to-br from-brand-50 to-skysoft-50 dark:from-night-card dark:to-night-soft rounded-2xl border border-brand-200 dark:border-night-border p-5 space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 class="font-extrabold text-lg text-slate-900 dark:text-white">${esc(state.circleStats.name)}</h3>
                            <p class="text-xs text-slate-600 dark:text-slate-300">تنافس شريف بلا لوحات صدارة فردية ولا أسماء — نعرض ثمرة القافلة الجماعية فقط.</p>
                        </div>
                        <span class="px-3 py-1 rounded-full bg-white dark:bg-night-card text-brand-700 dark:text-brand-200 text-xs font-bold border border-brand-200 dark:border-night-border">منضبطة بالإخلاص</span>
                    </div>

                    <div class="grid grid-cols-3 gap-3 text-center">
                        <div class="bg-white dark:bg-night-card p-3.5 rounded-xl border border-slate-200/70 dark:border-night-border">
                            <p class="text-2xl font-extrabold text-brand-600 dark:text-brand-200">${state.circleStats.totalParts}</p>
                            <p class="text-[11px] text-slate-500 font-bold">إجمالي أجزاء الحلقة</p>
                        </div>
                        <div class="bg-white dark:bg-night-card p-3.5 rounded-xl border border-slate-200/70 dark:border-night-border">
                            <p class="text-2xl font-extrabold text-skysoft-600 dark:text-skysoft-100">${state.circleStats.totalKhatmas}</p>
                            <p class="text-[11px] text-slate-500 font-bold">ختمات الحلقة معاً</p>
                        </div>
                        <div class="bg-white dark:bg-night-card p-3.5 rounded-xl border border-slate-200/70 dark:border-night-border">
                            <p class="text-2xl font-extrabold text-goldsoft-600 dark:text-goldsoft-400">${state.circleStats.totalDuas}</p>
                            <p class="text-[11px] text-slate-500 font-bold">دعوة بظهر الغيب</p>
                        </div>
                    </div>

                    <button onclick="sendSecretDua()" class="w-full py-3 rounded-xl bg-goldsoft-600 hover:bg-goldsoft-500 text-white font-extrabold text-sm shadow-sm transition-colors">
                        ✦ دعوتُ لإخواني الأئمة بظهر الغيب ✦
                    </button>
                </div>
            </div>`;
        }

        function toggleAwrad(id) {
            const k = todayKey();
            if (!state.awradLog[k]) state.awradLog[k] = {};
            state.awradLog[k][id] = !state.awradLog[k][id];
            saveState(); renderApp();
        }
        function incrementDhikr(id, max) {
            const cur = state.dhikrCounts[id] || 0;
            state.dhikrCounts[id] = cur >= max ? 0 : cur + 1;
            saveState(); renderApp();
        }
        function addPersonalPart() {
            state.personalKhatma.completedParts += 1;
            if (state.phase === 'ramadan') autoCompleteTask('t5');
            state.circleStats.totalParts += 1;
            const delta = { totalParts: 1 };
            let msg = 'الحمد لله الذي بنعمته تتم الصالحات.. اللهم تقبّل تلاوة هذا الجزء خالصةً لوجهك الكريم.';
            if (state.personalKhatma.completedParts >= 30) {
                state.personalKhatma.completedParts = 0;
                state.personalKhatma.completedKhatmas += 1;
                state.circleStats.totalKhatmas += 1;
                delta.totalKhatmas = 1;
                msg = 'مبارك إتمام الختمة! اللهم اجعلها شافعةً لنا وتقبّلها خالصةً لوجهك الكريم.';
            }
            saveState();
            if (window.cloudBridge) window.cloudBridge.incrementCircle(delta);
            scheduleTelemetrySync();
            renderApp();
            openIntentionModal(msg);
        }
        function sendSecretDua() {
            state.circleStats.totalDuas += 1;
            saveState();
            if (window.cloudBridge) window.cloudBridge.incrementCircle({ totalDuas: 1 });
            renderApp();
            showToast('آمين! ولك بمثل ما دعوت لإخوانك بظهر الغيب');
        }
        function openIntentionModal(text) {
            document.getElementById('intention-text').textContent = text;
            document.getElementById('intention-modal').classList.remove('hidden');
            document.getElementById('intention-modal').classList.add('flex');
        }
        function closeIntentionModal() {
            document.getElementById('intention-modal').classList.add('hidden');
            document.getElementById('intention-modal').classList.remove('flex');
        }

