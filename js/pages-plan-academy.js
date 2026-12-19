        /* ---------- الصفحة الجديدة: خطة التأهيل اليومية (شبكة الـ 50 يوماً + مشغّل الفيديو المدمج) ---------- */
        function renderPlan50Page() {
            const days = getPlan50Days();
            const todayIso = localTodayKey();
            const planStatus = getPlanStatus();
            const activeDayNum = planStatus.state === 'during' ? planStatus.day : 0; // 0 = لا يوجد يوم نشط (قبل البداية أو بعد النهاية)
            const selNum = Math.min(50, Math.max(1, state.plan50SelectedDay || activeDayNum || 1));
            const selDay = days[selNum - 1];
            const doneCount = Object.values(state.plan50Completed || {}).filter(Boolean).length;
            const watchedCount = Object.values(state.plan50Watched || {}).filter(Boolean).length;
            const missedCount = days.filter(d => d.date < todayIso && !state.plan50Completed[d.dayNumber]).length;

            const filteredDays = days.filter(d => {
                if (state.plan50PhaseFilter !== 'all' && d.phaseId !== Number(state.plan50PhaseFilter)) return false;
                if (state.plan50Filter === 'video') return !!d.video;
                if (state.plan50Filter === 'done') return !!state.plan50Completed[d.dayNumber];
                if (state.plan50Filter === 'missed') return d.date < todayIso && !state.plan50Completed[d.dayNumber];
                return true;
            });

            const linkedCard = selDay.cardId ? findAcademyCardById(selDay.cardId) : null;
            const isSelDone = !!state.plan50Completed[selDay.dayNumber];
            const isSelWatched = !!state.plan50Watched[selDay.dayNumber];
            const selNote = state.plan50Notes[selDay.dayNumber] || '';

            return `
            <div class="space-y-5 fade-in">
                <!-- الترويسة وشريط التقدم -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-4">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 class="text-xl font-extrabold text-slate-900 dark:text-white">خطة التأهيل لمدة 50 يومًا</h2>
                            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">من السبت 19 ديسمبر 2026 حتى السبت 6 فبراير 2027 — انقر على أي يوم للعودة إليه أو إتمامه.</p>
                        </div>
                        <div class="flex flex-wrap gap-2 text-xs font-bold">
                            <span class="px-3 py-1.5 rounded-xl bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-200">المنجز: ${doneCount} / 50</span>
                            <span class="px-3 py-1.5 rounded-xl bg-skysoft-50 dark:bg-skysoft-600/20 text-skysoft-600 dark:text-skysoft-100">الدروس المرئية: ${watchedCount} / 20</span>
                            ${missedCount > 0 && doneCount > 0 ? `<span class="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">فائتة: ${missedCount}</span>` : ''}
                        </div>
                    </div>

                    <div class="w-full h-2.5 bg-slate-100 dark:bg-night-soft rounded-full overflow-hidden">
                        <div class="h-full bg-gradient-to-l from-brand-500 to-skysoft-500 transition-all duration-300" style="width:${(doneCount / 50) * 100}%"></div>
                    </div>
                </div>

                ${planStatus.state !== 'during' ? `
                <div class="rounded-2xl border border-amber-200 dark:border-amber-700/50 bg-amber-50 dark:bg-amber-900/20 p-4 text-base text-amber-800 dark:text-amber-200 font-bold">${planStatusMessage(planStatus)}</div>` : ''}

                <!-- بطاقة اليوم المختار الكاملة -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-5 shadow-sm">
                    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-night-border pb-4">
                        <div>
                            <div class="flex flex-wrap items-center gap-2 mb-1">
                                <span class="px-3 py-1 rounded-full bg-brand-600 text-white text-xs font-extrabold">اليوم ${selDay.dayNumber} من 50</span>
                                <span class="text-xs font-bold text-slate-500 dark:text-slate-400">${selDay.weekday} — ${selDay.date}</span>
                            </div>
                            <p class="text-xs font-extrabold text-skysoft-600 dark:text-skysoft-100">${selDay.phaseTitle}</p>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                        ${activeDayNum && selDay.dayNumber !== activeDayNum ? `<button onclick="selectPlan50Day(${activeDayNum})" class="px-4 rounded-xl bg-skysoft-600 hover:bg-skysoft-500 text-white text-sm font-bold">العودة ليوم اليوم (${activeDayNum})</button>` : ''}
                            <button onclick="selectPlan50Day(${Math.max(1, selDay.dayNumber - 1)})" ${selDay.dayNumber === 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-night-soft text-xs font-bold disabled:opacity-40">السابق</button>
                            <button onclick="selectPlan50Day(${Math.min(50, selDay.dayNumber + 1)})" ${selDay.dayNumber === 50 ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-night-soft text-xs font-bold disabled:opacity-40">التالي</button>
                        </div>
                    </div>

                    <!-- مشغّل الفيديو المدمج داخل الموقع -->
                    ${selDay.video ? `
                    <div class="space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <span class="text-xs font-bold text-brand-600 dark:text-brand-200">${selDay.video.speaker} — ${selDay.video.track || 'مسار التأهيل'}</span>
                                <h3 class="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white">${selDay.video.title}</h3>
                            </div>
                            <span class="px-3 py-1 rounded-xl bg-slate-100 dark:bg-night-soft text-xs font-bold">المدة: ${selDay.video.duration || '—'}</span>
                        </div>
                        <div class="relative w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-night-border bg-black shadow-md" style="aspect-ratio: 16 / 9;">
                            <iframe id="plan50-video-iframe" class="absolute inset-0 w-full h-full" data-src="https://${state.videoServer === 'nocookie' ? 'www.youtube-nocookie.com' : 'www.youtube.com'}/embed/${selDay.video.youtubeId}?rel=0&modestbranding=1&playsinline=1&hl=ar" title="${selDay.video.title}" frameborder="0" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
                            <button type="button" id="plan50-video-facade" onclick="playPlan50Video()" aria-label="تشغيل الدرس: ${esc(selDay.video.title)}" class="absolute inset-0 w-full h-full flex flex-col items-center justify-center gap-3 bg-slate-900 text-white hover:bg-slate-800 transition-colors">
                                <span class="w-16 h-16 rounded-full bg-white/15 flex items-center justify-center text-3xl" aria-hidden="true">▶</span>
                                <span class="text-base font-bold">اضغط لتشغيل الدرس</span>
                                <span class="text-sm text-white/70">لا يُحمَّل مشغّل يوتيوب إلا عند الضغط</span>
                            </button>
                        </div>
                        <!-- شريط التحكم الذكي أسفل المشغّل -->
                        <div class="p-3 rounded-xl bg-slate-50 dark:bg-night-soft border border-slate-200/70 dark:border-night-border space-y-2.5">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <div class="flex flex-wrap items-center gap-2">
                                    <button onclick="toggleVideoServer()" class="px-3 py-1.5 rounded-xl bg-white dark:bg-night-card border border-slate-200 dark:border-night-border hover:border-brand-400 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors">
                                        تبديل الخادم (${state.videoServer === 'nocookie' ? 'الخادم البديل' : 'الخادم القياسي'}) ↻
                                    </button>
                                    <a href="https://www.youtube.com/watch?v=${selDay.video.youtubeId}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-900/30 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-200 border border-rose-200 dark:border-rose-800/50 text-xs font-bold transition-colors">
                                        فتح عبر يوتيوب (في حال منع صاحب القناة التضمين) ↗
                                    </a>
                                </div>
                                <button onclick="togglePlan50Watched(${selDay.dayNumber})" class="px-4 py-1.5 rounded-xl text-xs font-bold transition-colors ${isSelWatched ? 'bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200' : 'bg-skysoft-600 hover:bg-skysoft-500 text-white'}">
                                    ${isSelWatched ? 'تمت مشاهدة الدرس ✓' : 'تحديد الدرس كمشاهد'}
                                </button>
                            </div>
                            <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                ملاحظة: إذا ظهر تنبيه بعدم إمكانية التشغيل المدمج بسبب إعدادات صاحب القناة، يمكنك الضغط على «تبديل الخادم» أو مشاهدته مباشرة عبر زر «فتح عبر يوتيوب».
                            </p>
                        </div>
                    </div>` : ''}

                    <!-- بطاقة أكاديمية التأهيل المرتبطة باليوم -->
                    ${linkedCard ? `
                    <div class="p-4 rounded-2xl bg-brand-50/50 dark:bg-night-soft border border-brand-200/70 dark:border-night-border space-y-3 text-sm">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-extrabold text-brand-700 dark:text-brand-200">بطاقة تأهيل مقترحة اليوم — ${linkedCard.trackTitle}</span>
                            <span class="text-[11px] text-slate-500">قراءة: ${linkedCard.readTime} دقائق</span>
                        </div>
                        <h4 class="font-extrabold text-base text-slate-900 dark:text-white">${linkedCard.title}</h4>
                        <button type="button" onclick="openAcademyCard('${selDay.cardId}')" class="min-h-[44px] px-4 rounded-xl bg-brand-600 text-white text-sm font-bold">افتح البطاقة في الأكاديمية</button>
                        <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${linkedCard.summary}</p>
                        ${linkedCard.sections ? linkedCard.sections.map(s => `
                            <div>
                                <p class="font-bold text-xs text-brand-700 dark:text-brand-200 mb-1">${s.heading}</p>
                                <ul class="list-disc list-inside text-xs text-slate-700 dark:text-slate-300 space-y-1">${s.points.map(p => `<li>${p}</li>`).join('')}</ul>
                            </div>
                        `).join('') : ''}
                        ${linkedCard.highlight ? `<div class="p-3 rounded-xl bg-goldsoft-50 dark:bg-goldsoft-600/10 border border-goldsoft-200 dark:border-goldsoft-600/30 text-xs"><strong>${linkedCard.highlight.type}:</strong> ${linkedCard.highlight.text}</div>` : ''}
                    </div>` : ''}

                    <!-- ورد المراجعة اليومي ودفتر التثبيت -->
                    <div class="p-4 rounded-2xl bg-skysoft-50/60 dark:bg-night-soft border border-skysoft-200/70 dark:border-night-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <span class="text-xs font-extrabold text-skysoft-600 dark:text-skysoft-100 block mb-0.5">ورد المراجعة المقرر لهذا اليوم</span>
                            <p class="text-sm font-bold text-slate-800 dark:text-slate-200">${selDay.reviewTask}</p>
                        </div>
                        ${selDay.reviewJuz ? `<button onclick="openReviewJuz(${selDay.reviewJuz})" class="shrink-0 min-h-[44px] px-4 rounded-xl bg-brand-600 text-white text-sm font-bold">افتح مراجعة الجزء ${selDay.reviewJuz}</button>` : ''}
                        <button onclick="navigateTo('review')" class="shrink-0 px-4 py-2 rounded-xl bg-white dark:bg-night-card border border-skysoft-300 dark:border-night-border text-skysoft-600 dark:text-skysoft-100 text-xs font-bold hover:bg-skysoft-50">
                            إضافة موضع لدفتر التثبيت +
                        </button>
                    </div>

                    <!-- ملاحظات الإمام الشخصية وزر إتمام اليوم -->
                    <div class="space-y-3 pt-2 border-t border-slate-100 dark:border-night-border">
                        <textarea aria-label="دوّن فوائدك أو ملاحظاتك الشخصية لليوم" onchange="savePlan50Note(${selDay.dayNumber}, this.value)" rows="2" placeholder="دوّن فوائدك أو ملاحظاتك الشخصية لليوم ${selDay.dayNumber}..." class="w-full p-3 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs focus:outline-none focus:ring-2 focus:ring-brand-500">${esc(selNote)}</textarea>
                        <button onclick="togglePlan50Completed(${selDay.dayNumber})" class="w-full py-3 rounded-xl font-extrabold text-sm transition-colors ${isSelDone ? 'bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200' : 'bg-brand-600 hover:bg-brand-700 text-white shadow-sm'}">
                            ${isSelDone ? 'تم إتمام هذا اليوم بنجاح ✓ (اضغط للإلغاء)' : `إتمام اليوم ${selDay.dayNumber} من خطة التأهيل ✓`}
                        </button>
                    </div>
                </div>
                <!-- شبكة أيام الخطة والتصفية -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-4">
                    <!-- أزرار التصفية -->
                    <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div class="flex flex-wrap gap-1.5">
                            ${[
                                ['all', 'الكل (50)'],
                                ['video', 'دروس مرئية (20)'],
                                ['missed', 'أيام فائتة'],
                                ['done', 'منجزة']
                            ].map(([k, lbl]) => `
                                <button onclick="setPlan50Filter('${k}')" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${state.plan50Filter === k ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-night-soft text-slate-600 dark:text-slate-300'}">${lbl}</button>
                            `).join('')}
                        </div>
                        <select onchange="setPlan50PhaseFilter(this.value)" class="max-w-full min-w-0 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs font-bold">
                            <option value="all" ${state.plan50PhaseFilter === 'all' ? 'selected' : ''}>جميع المراحل الخمس</option>
                            ${PLAN_50_PHASES.map(p => `<option value="${p.id}" ${Number(state.plan50PhaseFilter) === p.id ? 'selected' : ''}>${p.title}</option>`).join('')}
                        </select>
                    </div>

                    <!-- شبكة المربعات التفاعلية (1 إلى 50) -->
                    <div class="grid grid-cols-5 sm:grid-cols-10 gap-2 pt-1">
                        ${filteredDays.map(d => {
                            const isDone = !!state.plan50Completed[d.dayNumber];
                            const isToday = d.dayNumber === activeDayNum;
                            const isMissed = d.date < todayIso && !isDone;
                            const isSel = d.dayNumber === selNum;

                            let boxCls = 'bg-slate-50 dark:bg-night-soft text-slate-600 dark:text-slate-300 border-slate-200 dark:border-night-border';
                            if (isDone) boxCls = 'bg-brand-100 dark:bg-brand-900/40 text-brand-800 dark:text-brand-200 border-brand-300 dark:border-brand-700';
                            else if (isToday) boxCls = 'bg-skysoft-100 dark:bg-skysoft-600/30 text-skysoft-700 dark:text-skysoft-100 border-skysoft-400';
                            else if (isMissed) boxCls = 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700/50';

                            return `
                            <button onclick="selectPlan50Day(${d.dayNumber})" class="relative p-2 rounded-xl border text-center transition-all hover:scale-105 ${boxCls} ${isSel ? 'ring-2 ring-brand-600 ring-offset-1 dark:ring-offset-night-card' : ''}">
                                <div class="text-xs font-extrabold">${d.dayNumber}</div>
                                <div class="text-[10px] opacity-80 flex items-center justify-center gap-0.5 mt-0.5">
                                    ${isDone ? '<span>✓</span>' : ''}
                                    ${d.video ? '<span title="درس مرئي">▶</span>' : (d.cardId ? '<span title="بطاقة تأهيل">❖</span>' : '<span>•</span>')}
                                </div>
                            </button>`;
                        }).join('')}
                    </div>

                    <!-- دليل الألوان -->
                    <div class="flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                        <span class="flex items-center gap-1"><span class="w-3 h-3 rounded bg-brand-200 inline-block"></span> منجز</span>
                        <span class="flex items-center gap-1"><span class="w-3 h-3 rounded bg-skysoft-200 inline-block"></span> اليوم النشط</span>
                        <span class="flex items-center gap-1"><span class="w-3 h-3 rounded bg-amber-200 inline-block"></span> يوم فائت للعودة</span>
                        <span class="flex items-center gap-1">▶ درس مرئي مدمج</span>
                        <span class="flex items-center gap-1">❖ بطاقة تأهيل</span>
                    </div>
                </div>
            </div>`;
        }

        // مشغّل يوتيوب لا يُحمَّل إلا عند الضغط (توفير بيانات وخصوصية)
        function playPlan50Video() {
            if (window.ZadAudio) window.ZadAudio.pause();
            const f = document.getElementById('plan50-video-iframe');
            const b = document.getElementById('plan50-video-facade');
            if (f && f.dataset.src) { f.src = f.dataset.src; }
            if (b) b.remove();
        }
        function selectPlan50Day(n) { stopActiveVideo(); state.plan50SelectedDay = n; saveState(); renderApp(); }
        function toggleVideoServer() {
            state.videoServer = state.videoServer === 'nocookie' ? 'standard' : 'nocookie';
            saveState();
            renderApp();
            showToast(state.videoServer === 'nocookie' ? 'تم التبديل إلى الخادم البديل لتشغيل الفيديو' : 'تم التبديل إلى الخادم القياسي لتشغيل الفيديو');
        }
        function setPlan50Filter(f) { state.plan50Filter = f; saveState(); renderApp(); }
        function setPlan50PhaseFilter(p) { state.plan50PhaseFilter = p; saveState(); renderApp(); }
        function togglePlan50Watched(n) {
            state.plan50Watched[n] = !state.plan50Watched[n];
            if (state.plan50Watched[n] && state.phase !== 'ramadan') { const st = getPlanStatus(); if (st.state === 'during' && st.day === n) autoCompleteTask('t5'); }
            saveState(); renderApp();
            showToast(state.plan50Watched[n] ? 'تم تسجيل مشاهدة الدرس' : 'تم إلغاء تحديد المشاهدة');
        }
        function togglePlan50Completed(n) {
            state.plan50Completed[n] = !state.plan50Completed[n];
            syncSelfParticipant();
            saveState();
            scheduleTelemetrySync();
            renderApp();
            showToast(state.plan50Completed[n] ? `أحسنت! تم إتمام اليوم ${n}` : 'تم إلغاء إتمام اليوم');
        }
        function savePlan50Note(n, val) { state.plan50Notes[n] = val; saveState(); showToast('تم حفظ ملاحظتك لهذا اليوم'); }

        /* ---------- الصفحة 2: أكاديمية التأهيل ---------- */
        function renderAcademyPage() {
            const track = ACADEMY_DATA.find(t => t.id === state.academyActiveTrack) || ACADEMY_DATA[0];
            return `
            <div class="space-y-5 fade-in">
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5">
                    <h2 class="text-xl font-extrabold text-slate-900 dark:text-white">أكاديمية التأهيل والاستعداد</h2>
                    <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">بطاقات عملية مركزة ومصادر شرعية موثقة لتهيئة الإمام صوتاً وقلباً وفقهاً.</p>

                    ${(() => { const nx = nextUnreadAcademyCard(); return nx ? `<button type="button" onclick="openAcademyCard('${nx.id}')" class="mt-3 min-h-[44px] px-4 rounded-xl bg-brand-600 text-white font-bold">${state.academyLastCard ? 'تابع القراءة' : 'ابدأ القراءة'}: ${esc(nx.title)}</button>` : '<p class="mt-3 text-sm font-bold text-brand-700 dark:text-brand-200">أتممت قراءة كل البطاقات، بارك الله فيك.</p>'; })()}
                    <div class="flex flex-wrap gap-2 mt-4">
                        ${ACADEMY_DATA.map(t => `
                            <button onclick="setAcademyTrack('${t.id}')" class="px-4 py-2 rounded-xl text-sm font-bold transition-all ${t.id === track.id ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 dark:bg-night-soft text-slate-600 dark:text-slate-300 hover:bg-slate-200'}">
                                ${t.title} (${t.cards.length})
                            </button>
                        `).join('')}
                    </div>
                </div>

                <!-- البطاقات العملية -->
                <div class="space-y-3">
                    ${track.cards.map((card, idx) => {
                        const isRead = !!state.academyRead[card.id];
                        const note = state.academyNotes[card.id] || '';
                        return `
                        <details id="card-${esc(card.id)}" ${state.academyFocusCard === card.id ? 'open' : ''} class="group bg-white dark:bg-night-card rounded-2xl border ${isRead ? 'border-brand-300 dark:border-brand-700/50' : 'border-slate-200/80 dark:border-night-border'} overflow-hidden shadow-sm">
                            <summary class="list-none cursor-pointer p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-night-soft/50 transition-colors">
                                <div class="flex items-center gap-3">
                                    <span class="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold ${isRead ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200' : 'bg-slate-100 dark:bg-night-soft text-slate-600 dark:text-slate-300'}">${isRead ? '✓' : idx + 1}</span>
                                    <div>
                                        <h3 class="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">${card.title}</h3>
                                        <p class="text-xs text-slate-500 dark:text-slate-400">وقت القراءة: ${card.readTime} دقائق</p>
                                    </div>
                                </div>
                                <span class="text-slate-400 group-open:rotate-180 transition-transform">▾</span>
                            </summary>
                            <div class="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 dark:border-night-border space-y-4 text-sm">
                                <p class="text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-night-soft p-3.5 rounded-xl">${card.summary}</p>
                                ${card.sections ? card.sections.map(s => `
                                    <div>
                                        <h4 class="font-bold text-brand-700 dark:text-brand-200 mb-1.5">${s.heading}</h4>
                                        <ul class="list-disc list-inside space-y-1.5 text-slate-700 dark:text-slate-300 leading-relaxed">
                                            ${s.points.map(p => `<li>${p}</li>`).join('')}
                                        </ul>
                                    </div>
                                `).join('') : ''}
                                ${card.table ? `
                                    <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-night-border">
                                        <table role="table" class="rtable w-full text-right text-xs sm:text-sm">
                                            <thead class="bg-slate-100 dark:bg-night-soft">
                                                <tr role="row">${card.table.headers.map(h => `<th role="columnheader" class="p-3 font-bold">${h}</th>`).join('')}</tr>
                                            </thead>
                                            <tbody class="divide-y divide-slate-100 dark:divide-night-border">
                                                ${card.table.rows.map(r => `<tr role="row">${r.map((c, ci) => `<td role="cell" class="p-3 break-words" data-label="${esc((card.table.headers[ci] || ''))}">${c}</td>`).join('')}</tr>`).join('')}
                                            </tbody>
                                        </table>
                                    </div>
                                ` : ''}
                                ${card.highlight ? `
                                    <div class="p-3.5 rounded-xl bg-goldsoft-50 dark:bg-goldsoft-600/10 border border-goldsoft-200 dark:border-goldsoft-600/30 text-slate-800 dark:text-goldsoft-100">
                                        <strong class="block text-goldsoft-600 dark:text-goldsoft-400 mb-1">${card.highlight.type}:</strong>
                                        <span>${card.highlight.text}</span>
                                    </div>
                                ` : ''}
                                <!-- ملاحظة شخصية وزر تمت القراءة -->
                                <div class="pt-3 border-t border-slate-100 dark:border-night-border flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                                    <input aria-label="دوّن ملاحظتك الشخصية على هذه البطاقة" type="text" value="${esc(note)}" onchange="saveAcademyNote('${card.id}', this.value)" placeholder="دوّن ملاحظتك الشخصية على هذه البطاقة..." class="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs focus:outline-none focus:ring-2 focus:ring-brand-500">
                                    <button onclick="toggleAcademyRead('${card.id}')" class="px-4 py-2 rounded-xl font-bold text-xs transition-colors ${isRead ? 'bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200' : 'bg-brand-600 hover:bg-brand-700 text-white'}">
                                        ${isRead ? 'تمت القراءة ✓' : 'تحديد كمقروءة'}
                                    </button>
                                </div>
                            </div>
                        </details>`;
                    }).join('')}
                </div>

                <!-- مكتبة المصادر الموثوقة -->
                <div class="bg-white dark:bg-night-card rounded-2xl border border-slate-200/80 dark:border-night-border p-5 space-y-4">
                    <div>
                        <h3 class="font-extrabold text-lg text-slate-900 dark:text-white">مكتبة المصادر الموثوقة لهذا المسار</h3>
                        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">مصنّفة وفق سياسة الحقوق الشرعية الثلاثية احتراماً لحقوق المؤلفين والناشرين.</p>
                    </div>
                    <div class="grid sm:grid-cols-2 gap-3">
                        ${track.resources.map(res => {
                            const pol = LICENSE_POLICIES[res.policy];
                            return `
                            <div class="p-4 rounded-xl border border-slate-200/80 dark:border-night-border bg-slate-50/50 dark:bg-night-soft/50 flex flex-col justify-between gap-2">
                                <div>
                                    <div class="flex items-center justify-between gap-2 mb-1.5">
                                        <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${pol.cls}">${pol.label}</span>
                                        <span class="text-[11px] text-slate-400 font-bold">${res.type}</span>
                                    </div>
                                    <h4 class="font-extrabold text-sm text-slate-900 dark:text-white">${res.title}</h4>
                                    <p class="text-xs text-brand-700 dark:text-brand-200 font-medium">${res.author}</p>
                                </div>
                                <p class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">${res.note}</p>
                            </div>`;
                        }).join('')}
                    </div>
                </div>
            </div>`;
        }

        function nextUnreadAcademyCard() {
            for (const t of ACADEMY_DATA) for (const c of t.cards) if (!state.academyRead[c.id]) return c;
            return null;
        }
        function setAcademyTrack(id) { state.academyActiveTrack = id; saveState(); renderApp(); }
        function toggleAcademyRead(id) {
            state.academyRead[id] = !state.academyRead[id];
            if (state.academyRead[id]) { state.academyLastCard = id; if (state.phase !== 'ramadan') autoCompleteTask('t3'); }
            saveState();
            scheduleTelemetrySync();
            renderApp();
            showToast(state.academyRead[id] ? 'تم حفظ الإنجاز' : 'تم إلغاء التحديد');
        }
        function saveAcademyNote(id, val) { state.academyNotes[id] = val; saveState(); showToast('تم حفظ ملاحظتك الشخصية'); }

