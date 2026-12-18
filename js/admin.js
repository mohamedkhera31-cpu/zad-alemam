        function setAdminTab(tab) {
            state.adminActiveTab = tab;
            saveState();
            renderAdminDashboard();
        }

        function refreshAdminCloudStats() {
            if (window.cloudBridge && window.cloudBridge.refreshAll) {
                window.cloudBridge.refreshAll().then(() => {
                    renderAdminDashboard();
                    showToast('تم تحديث الإحصاءات السحابية الآن');
                });
            } else {
                renderAdminDashboard();
                showToast('تم تحديث الإحصاءات المحلية');
            }
        }


        function exportAdminReport() {
            const records = cloudConnected ? cloudTelemetryList : [];
            const report = {
                generatedAt: new Date().toISOString(),
                mode: cloudConnected ? 'سحابي صامت' : 'محلي احتياطي',
                totalImams: records.length,
                circleStats: state.circleStats,
                participants: records,
                suggestions: cloudConnected && cloudSuggestionsList.length ? cloudSuggestionsList : state.suggestions
            };
            const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `zad-al-imam-admin-report-${todayKey()}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('تم تصدير تقرير الإحصاءات بنجاح');
        }

        function renderAdminDashboard() {
            updateAdminStatusBadge();
            const body = document.getElementById('admin-dashboard-body');
            if (!body) return;

            const activeTab = state.adminActiveTab || 'overview';
            // لا نحتسب جهاز المشرف نفسه: تظهر هنا فقط الأجهزة التي وافقت على الإحصاءات وأرسلت سجلها فعلاً
            const records = cloudConnected ? cloudTelemetryList : [];
            const suggestionsList = (cloudConnected && cloudSuggestionsList.length > 0) ? cloudSuggestionsList : (state.suggestions || []);

            const nowTs = Date.now();
            const dayMs = 24 * 60 * 60 * 1000;
            const totalImams = records.length;
            const activeToday = records.filter(r => (nowTs - (r.lastActiveTs || 0)) <= dayMs || r.lastActive === todayKey()).length;
            const activeWeek = records.filter(r => (nowTs - (r.lastActiveTs || 0)) <= (7 * dayMs)).length;
            const totalVisits = records.reduce((a, r) => a + (r.visitCount || 1), 0);
            const avgCompletion = totalImams ? Math.round((records.reduce((a, r) => a + (r.completedDaysCount || 0), 0) / (totalImams * 50)) * 100) : 0;

            // تجميع زيارات الأقسام عبر جميع الأجهزة
            const aggClicks = { home: 0, plan50: 0, academy: 0, review: 0, ramadan: 0, awrad: 0 };
            const dayFreq = {};
            records.forEach(r => {
                const sc = r.sectionClicks || {};
                Object.keys(aggClicks).forEach(k => { aggClicks[k] += (sc[k] || 0); });
                (r.completedDaysList || []).forEach(d => { dayFreq[d] = (dayFreq[d] || 0) + 1; });
            });
            const maxClick = Math.max(1, ...Object.values(aggClicks));
            const secLabels = { home: 'لوحة اليوم', plan50: 'خطة الـ 50 يوماً', academy: 'أكاديمية التأهيل', review: 'المراجعة والتثبيت', ramadan: 'ليالي رمضان', awrad: 'الميزان والختمات' };

            const phaseStats = PLAN_50_PHASES.map(ph => {
                let totalDoneInPhase = 0;
                for (let d = ph.start; d <= ph.end; d++) totalDoneInPhase += (dayFreq[d] || 0);
                const pct = totalImams ? Math.round((totalDoneInPhase / (totalImams * 10)) * 100) : 0;
                return { title: ph.title, pct: Math.min(100, pct) };
            });

            const topDays = Object.entries(dayFreq)
                .map(([day, count]) => ({ day: Number(day), count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 5);

            const unreadSugg = suggestionsList.filter(s => !s.reviewed).length;

            body.innerHTML = `
                <!-- تبويبات لوحة الإشراف الأربع -->
                <div class="flex flex-wrap gap-2 bg-white dark:bg-night-card p-2 rounded-2xl border border-slate-200 dark:border-night-border">
                    ${[
                        ['overview', 'المؤشرات الحية'],
                        ['participants', `المشاركون (${totalImams})`],
                        ['videos', 'إدارة روابط الفيديوهات'],
                        ['suggestions', `صندوق المقترحات والتقارير (${unreadSugg})`]
                    ].map(([k, lbl]) => `
                        <button onclick="setAdminTab('${k}')" class="px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors ${activeTab === k ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 dark:bg-night-soft text-slate-600 dark:text-slate-300 hover:bg-slate-200'}">${lbl}</button>
                    `).join('')}
                </div>

                ${activeTab === 'overview' ? `
                ${totalImams === 0 ? '<p class="p-3 rounded-xl bg-slate-50 dark:bg-night-soft text-sm text-slate-600 dark:text-slate-300" role="status">لا مشاركين بعد. تظهر الأرقام هنا تلقائياً عندما يوافق مستخدمون على مشاركة الإحصاءات المجهولة.</p>' : ''}
                <div class="p-3 rounded-xl border border-rose-200 dark:border-rose-800/50 flex flex-wrap items-center justify-between gap-2">
                    <p class="text-sm text-slate-700 dark:text-slate-200">تصفير بيانات الاختبار السحابية (سجلات الأجهزة وعدّاد الحلقة). لا يمسّ المقترحات ولا روابط الفيديو.</p>
                    <button onclick="resetCloudStatsUi()" class="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold">تصفير العدّادات</button>
                </div>
                <!-- بطاقات مؤشرات الجدوى الحية -->
                <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div class="bg-white dark:bg-night-card p-3.5 rounded-2xl border border-slate-200 dark:border-night-border">
                        <p class="text-[11px] text-slate-500 font-bold">إجمالي الأئمة الزائرين</p>
                        <p class="text-2xl font-extrabold text-brand-600 dark:text-brand-200 mt-1">${totalImams}</p>
                    </div>
                    <div class="bg-white dark:bg-night-card p-3.5 rounded-2xl border border-slate-200 dark:border-night-border">
                        <p class="text-[11px] text-slate-500 font-bold">النشطون اليوم (24 س)</p>
                        <p class="text-2xl font-extrabold text-skysoft-600 dark:text-skysoft-100 mt-1">${activeToday}</p>
                    </div>
                    <div class="bg-white dark:bg-night-card p-3.5 rounded-2xl border border-slate-200 dark:border-night-border">
                        <p class="text-[11px] text-slate-500 font-bold">النشطون هذا الأسبوع</p>
                        <p class="text-2xl font-extrabold text-brand-600 dark:text-brand-200 mt-1">${activeWeek}</p>
                    </div>
                    <div class="bg-white dark:bg-night-card p-3.5 rounded-2xl border border-slate-200 dark:border-night-border">
                        <p class="text-[11px] text-slate-500 font-bold">إجمالي الزيارات</p>
                        <p class="text-2xl font-extrabold text-skysoft-600 dark:text-skysoft-100 mt-1">${totalVisits}</p>
                    </div>
                    <div class="bg-white dark:bg-night-card p-3.5 rounded-2xl border border-slate-200 dark:border-night-border col-span-2 sm:col-span-1">
                        <p class="text-[11px] text-slate-500 font-bold">متوسط إنجاز الـ 50 يوماً</p>
                        <p class="text-2xl font-extrabold text-goldsoft-600 dark:text-goldsoft-400 mt-1">${avgCompletion}%</p>
                    </div>
                </div>

                <!-- رسوم بيانية شريطية عربية -->
                <div class="grid md:grid-cols-3 gap-4">
                    <div class="bg-white dark:bg-night-card p-4 rounded-2xl border border-slate-200 dark:border-night-border space-y-2.5">
                        <h4 class="font-extrabold text-sm text-slate-900 dark:text-white">الأقسام الأكثر استخداماً</h4>
                        ${Object.keys(secLabels).map(k => {
                            const val = aggClicks[k] || 0;
                            const pct = Math.round((val / maxClick) * 100);
                            return `
                            <div class="space-y-1">
                                <div class="flex justify-between text-xs"><span>${secLabels[k]}</span><strong>${val}</strong></div>
                                <div class="w-full h-2 bg-slate-100 dark:bg-night-soft rounded-full overflow-hidden"><div class="h-full bg-skysoft-500" style="width:${pct}%"></div></div>
                            </div>`;
                        }).join('')}
                    </div>
                    <div class="bg-white dark:bg-night-card p-4 rounded-2xl border border-slate-200 dark:border-night-border space-y-2.5">
                        <h4 class="font-extrabold text-sm text-slate-900 dark:text-white">التقدم عبر المراحل الخمس</h4>
                        ${phaseStats.map(ps => `
                            <div class="space-y-1">
                                <div class="flex justify-between text-xs"><span class="truncate">${ps.title}</span><strong>${ps.pct}%</strong></div>
                                <div class="w-full h-2 bg-slate-100 dark:bg-night-soft rounded-full overflow-hidden"><div class="h-full bg-brand-500" style="width:${ps.pct}%"></div></div>
                            </div>
                        `).join('')}
                    </div>
                    <div class="bg-white dark:bg-night-card p-4 rounded-2xl border border-slate-200 dark:border-night-border space-y-2.5">
                        <h4 class="font-extrabold text-sm text-slate-900 dark:text-white">أكثر الأيام إنجازاً</h4>
                        ${topDays.length === 0 ? '<p class="text-xs text-slate-400">لم تُسجّل أيام منجزة بعد.</p>' : topDays.map(td => `
                            <div class="space-y-1">
                                <div class="flex justify-between text-xs"><span>اليوم ${td.day} من الخطة</span><strong>${td.count} إمام</strong></div>
                                <div class="w-full h-2 bg-slate-100 dark:bg-night-soft rounded-full overflow-hidden"><div class="h-full bg-goldsoft-500" style="width:${Math.min(100, Math.round((td.count / totalImams) * 100))}%"></div></div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                ` : ''}

                ${activeTab === 'participants' ? `
                <!-- جدول متابعة المشاركين الحقيقيين -->
                <div class="bg-white dark:bg-night-card p-4 rounded-2xl border border-slate-200 dark:border-night-border space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <h4 class="font-extrabold text-sm text-slate-900 dark:text-white">جدول متابعة المشاركين (${totalImams})</h4>
                        <span class="text-[11px] px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-200 font-bold">الأوراد السرية ونصوص دفتر التثبيت محجوبة تماماً للخصوصية</span>
                    </div>
                    <div class="overflow-x-auto">
                        <table role="table" class="rtable w-full text-right text-xs">
                            <thead class="bg-slate-100 dark:bg-night-soft">
                                <tr role="row">
                                    <th role="columnheader" class="p-2.5">الكنية</th>
                                    <th role="columnheader" class="p-2.5">رمز الجهاز</th>
                                    <th role="columnheader" class="p-2.5">آخر نشاط</th>
                                    <th role="columnheader" class="p-2.5">الزيارات</th>
                                    <th role="columnheader" class="p-2.5">خطة الـ 50</th>
                                    <th role="columnheader" class="p-2.5">الأكاديمية</th>
                                    <th role="columnheader" class="p-2.5">أجزاء الختمة</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100 dark:divide-night-border">
                                ${records.map(r => `
                                    <tr role="row">
                                        <td role="cell" data-label="الكنية" class="p-2.5 font-bold">${esc(r.nickname || 'إمام مشارك')}</td>
                                        <td role="cell" data-label="رمز الجهاز" class="p-2.5 text-slate-400">${esc((r.deviceId || 'محلي').slice(0, 10))}</td>
                                        <td role="cell" data-label="آخر نشاط" class="p-2.5">${esc(r.lastSeen || r.lastActive || '—')}</td>
                                        <td role="cell" data-label="الزيارات" class="p-2.5 font-bold">${esc(Number(r.visitCount) || 1)}</td>
                                        <td role="cell" data-label="خطة الـ 50" class="p-2.5 font-bold text-brand-600">${Math.round(((Number(r.completedDaysCount) || 0) / 50) * 100)}% (${Number(r.completedDaysCount) || 0})</td>
                                        <td role="cell" data-label="الأكاديمية" class="p-2.5">${Number(r.academyReadCount) || 0} / 17</td>
                                        <td role="cell" data-label="أجزاء الختمة" class="p-2.5 font-bold text-skysoft-600">${Number(r.khatmaParts) || 0}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
                ` : ''}

                ${activeTab === 'videos' ? `
                <!-- أداة إدارة وتعديل روابط الفيديوهات -->
                <div class="bg-white dark:bg-night-card p-5 rounded-2xl border border-slate-200 dark:border-night-border space-y-4">
                    <div>
                        <h4 class="font-extrabold text-base text-slate-900 dark:text-white">إدارة وتعديل روابط الدروس المرئية (للأيام 1 إلى 50)</h4>
                        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">أي تعديل تحفظه هنا يُرفع سحابياً إلى <code class="font-mono">videoOverrides</code> ويظهر تلقائياً لجميع الأئمة.</p>
                    </div>
                    <div class="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                        <select id="adm-vid-day" onchange="prefillAdminVideoForm(this.value)" class="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs font-bold">
                            ${Array.from({ length: 50 }, (_, i) => `<option value="${i + 1}">اليوم ${i + 1}</option>`).join('')}
                        </select>
                        <input aria-label="رابط يوتيوب أو الكود" id="adm-vid-url" type="text" placeholder="رابط يوتيوب أو الكود" class="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs">
                        <input aria-label="عنوان الدرس" id="adm-vid-title" type="text" placeholder="عنوان الدرس" class="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs">
                        <input aria-label="اسم الشيخ" id="adm-vid-speaker" type="text" placeholder="اسم الشيخ" class="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs">
                        <input aria-label="المدة (مثال: 0:45)" id="adm-vid-dur" type="text" placeholder="المدة (مثال: 0:45)" class="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-xs">
                    </div>
                    <button onclick="saveAdminVideoOverride()" class="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold">حفظ وتعميم الفيديو لهذا اليوم</button>
                </div>
                ` : ''}

                ${activeTab === 'suggestions' ? `
                <!-- صندوق المقترحات والتقارير وحالة الربط -->
                <div class="grid lg:grid-cols-3 gap-4">
                    <div class="lg:col-span-2 bg-white dark:bg-night-card p-5 rounded-2xl border border-slate-200 dark:border-night-border space-y-3">
                        <h4 class="font-extrabold text-base text-slate-900 dark:text-white">صندوق مقترحات وملاحظات الأئمة (${suggestionsList.length})</h4>
                        <div class="space-y-2.5">
                            ${suggestionsList.length === 0 ? '<p class="text-xs text-slate-400">لا توجد مقترحات واردة حتى الآن.</p>' : suggestionsList.map(s => `
                                <div class="p-3.5 rounded-xl border ${s.reviewed ? 'border-slate-100 dark:border-night-border opacity-60' : 'border-skysoft-200 bg-skysoft-50/40 dark:bg-night-soft'} flex items-start justify-between gap-3 text-xs">
                                    <div>
                                        <div class="font-bold text-slate-900 dark:text-white">${esc(s.nickname || 'إمام مشارك')} <span class="text-skysoft-600">(${esc(s.type)})</span> — <span class="text-slate-400">${esc(s.date)}</span></div>
                                        <p class="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">${esc(s.text)}</p>
                                    </div>
                                    ${!s.reviewed ? `<button data-id="${esc(s.id)}" onclick="markSuggestionReviewed(this.dataset.id)" class="shrink-0 px-3 py-1.5 rounded-lg bg-brand-600 text-white font-bold">تمت المراجعة</button>` : '<span class="text-brand-600 font-bold">مقروء ✓</span>'}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    <div class="bg-white dark:bg-night-card p-5 rounded-2xl border border-slate-200 dark:border-night-border space-y-3.5">
                        <h4 class="font-extrabold text-sm text-slate-900 dark:text-white">حالة الربط السحابي والتقارير</h4>
                        <div class="p-3 rounded-xl bg-brand-50/70 dark:bg-night-soft border border-brand-200/70 dark:border-night-border text-xs space-y-1">
                            <p class="font-extrabold text-brand-700 dark:text-brand-200">المشروع المدمج: zad-al-imam</p>
                            <p class="text-slate-600 dark:text-slate-300">القاعدة: Firebase Realtime Database (europe-west1)</p>
                            <p class="text-slate-600 dark:text-slate-300">الحالة: <strong>${cloudConnected ? 'متصل ونشط ✓' : 'احتياطي محلي'}</strong></p>
                        </div>
                        <button onclick="exportAdminReport()" class="w-full py-2.5 rounded-xl bg-skysoft-600 hover:bg-skysoft-500 text-white text-xs font-bold">تصدير تقرير الإحصاءات (JSON)</button>
                        <hr class="border-slate-100 dark:border-night-border">
                        <h5 class="font-extrabold text-xs text-slate-900 dark:text-white">حساب المشرف</h5>
                        <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">كلمة المرور تُدار من Firebase Console (Authentication). لا يوجد رمز محفوظ داخل الصفحة.</p>
                        <button onclick="adminSignOutUi()" class="px-4 py-2 rounded-xl bg-goldsoft-600 hover:bg-goldsoft-500 text-white text-xs font-bold">تسجيل خروج المشرف</button>
                    </div>
                </div>
                ` : ''}
            `;
            if (activeTab === 'videos') prefillAdminVideoForm(1);
        }
        function openAdminAuthModal() {
            // إن كان المشرف مسجّلاً الدخول مسبقاً على هذا الجهاز نفتح اللوحة مباشرة
            if (window.cloudBridge && window.cloudBridge.isAdmin && window.cloudBridge.isAdmin()) { openAdminModal(); return; }
            const inp = document.getElementById('admin-pin-input');
            if (inp) inp.value = '';
            document.getElementById('admin-auth-modal').classList.remove('hidden');
            document.getElementById('admin-auth-modal').classList.add('flex');
        }
        function closeAdminAuthModal() {
            document.getElementById('admin-auth-modal').classList.add('hidden');
            document.getElementById('admin-auth-modal').classList.remove('flex');
        }
        async function verifyAdminLogin() {
            const email = (document.getElementById('admin-email-input').value || '').trim();
            const pass = document.getElementById('admin-pin-input').value || '';
            if (!email || !pass) { showToast('أدخل البريد وكلمة المرور', 'warn'); return; }
            if (!window.cloudBridge || !window.cloudBridge.adminSignIn) { showToast('الاتصال السحابي غير جاهز بعد، حاول بعد لحظات', 'warn'); return; }
            const btn = document.getElementById('admin-login-btn');
            if (btn) btn.disabled = true;
            try {
                const r = await window.cloudBridge.adminSignIn(email, pass);
                if (r && r.ok) {
                    document.getElementById('admin-pin-input').value = '';
                    closeAdminAuthModal();
                    openAdminModal();
                } else {
                    showToast((r && r.message) || 'تعذّر تسجيل الدخول', 'warn');
                }
            } finally {
                if (btn) btn.disabled = false;
            }
        }
        async function adminSignOutUi() {
            if (window.cloudBridge && window.cloudBridge.adminSignOut) await window.cloudBridge.adminSignOut();
            closeAdminModal();
            showToast('تم تسجيل خروج المشرف');
        }
        function openAdminModal() {
            renderAdminDashboard();
            document.getElementById('admin-modal').classList.remove('hidden');
            document.getElementById('admin-modal').classList.add('flex');
        }
        function closeAdminModal() {
            document.getElementById('admin-modal').classList.add('hidden');
            document.getElementById('admin-modal').classList.remove('flex');
        }

        function extractYoutubeId(input) {
            const val = (input || '').trim();
            if (/^[a-zA-Z0-9_-]{11}$/.test(val)) return val;
            const match = val.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
            return match ? match[1] : null;
        }

        function prefillAdminVideoForm(dayNum) {
            const d = getPlan50Days()[Number(dayNum) - 1];
            const v = d && d.video ? d.video : {};
            const urlEl = document.getElementById('adm-vid-url');
            if (!urlEl) return;
            urlEl.value = v.youtubeId || '';
            document.getElementById('adm-vid-title').value = v.title || '';
            document.getElementById('adm-vid-speaker').value = v.speaker || '';
            document.getElementById('adm-vid-dur').value = v.duration || '';
        }

        function saveAdminVideoOverride() {
            const dayNum = Number(document.getElementById('adm-vid-day').value);
            const rawUrl = document.getElementById('adm-vid-url').value;
            const youtubeId = extractYoutubeId(rawUrl);
            const title = (document.getElementById('adm-vid-title').value || '').trim();
            const speaker = (document.getElementById('adm-vid-speaker').value || '').trim() || 'درس تأهيلي';
            const duration = (document.getElementById('adm-vid-dur').value || '').trim() || '—';
            if (!youtubeId || !title) { showToast('يرجى إدخال رابط يوتيوب صحيح وعنوان للدرس', 'warn'); return; }
            const payload = { dayNumber: dayNum, youtubeId, title, speaker, duration, track: 'تحديث المشرف' };
            state.videoOverrides[dayNum] = payload;
            saveState();
            if (window.cloudBridge) window.cloudBridge.saveVideoOverride(dayNum, payload);
            renderApp();
            showToast(`تم تحديث الدرس المرئي لليوم ${dayNum} وتعميمه بنجاح`);
        }

        function markSuggestionReviewed(id) {
            const s = state.suggestions.find(x => x.id === id);
            if (s) s.reviewed = true;
            const cs = cloudSuggestionsList.find(x => x.id === id);
            if (cs) cs.reviewed = true;
            saveState();
            if (window.cloudBridge) window.cloudBridge.markSuggestionReviewed(id);
            renderAdminDashboard();
            showToast('تم تحديد المقترح كمراجع');
        }

        async function resetCloudStatsUi() {
            if (!window.cloudBridge || !window.cloudBridge.resetAllStats || !window.cloudBridge.isAdmin()) { showToast('يلزم تسجيل دخول المشرف أولاً', 'warn'); return; }
            if (!confirm('سيُحذف نهائياً من الخادم: كل سجلات الأجهزة (telemetry) وعدّاد الحلقة الجماعي. لا يمكن التراجع. متابعة؟')) return;
            const r = await window.cloudBridge.resetAllStats();
            if (!r || !r.ok) { showToast('تعذّر التصفير. تحقق من الاتصال وصلاحيتك.', 'warn'); return; }
            state.circleStats.totalParts = 0; state.circleStats.totalKhatmas = 0; state.circleStats.totalDuas = 0;
            saveState(); renderAdminDashboard();
            showToast(`تم التصفير (${r.n} سجل جهاز + عدّاد الحلقة)`);
        }
