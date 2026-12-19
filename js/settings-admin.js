        /* ==========================================================================
           6. الإعدادات والنسخ الاحتياطي (JSON)
           ========================================================================== */

        function openSettingsModal() {
            const cfg = getSeasonCfg();
            document.getElementById('setting-nickname').value = state.nickname;
            document.getElementById('setting-days-left').value = state.daysLeftManual !== null && state.daysLeftManual !== undefined ? state.daysLeftManual : '';
            document.getElementById('setting-current-night').value = state.currentNightManual || '';
            document.getElementById('setting-phase').value = state.phaseMode === 'manual' ? (state.phase === 'ramadan' ? 'ramadan' : 'pre_ramadan') : 'auto';
            document.getElementById('setting-first-night').value = cfg.firstNightISO;
            document.getElementById('setting-nights').value = String(cfg.nights);
            document.getElementById('setting-first-fast').textContent = 'أول يوم صيام: ' + arabicDateLong(cfg.firstFastISO);
            document.getElementById('setting-telemetry').checked = canShareTelemetry();
            applyDarkMode(); // يزامن مفتاح الوضع الليلي مع حالته الفعلية
            const vl = document.getElementById('app-version-line');
            if (vl) vl.textContent = APP_VERSION ? 'زاد الإمام — الإصدار ' + APP_VERSION : '';
            const m = document.getElementById('settings-modal');
            const sc = document.getElementById('settings-scroll'); if (sc) sc.scrollTop = 0;
            m.querySelectorAll('details').forEach(d => { d.open = false; }); // مطوية افتراضياً عند كل فتح
            settingsDirty = false;
            if (audioEnabled()) ensureAudioModule().then((ok) => { if (ok) window.ZadAudioUI.renderSettings(); });
            m.classList.remove('hidden');
            m.classList.add('flex');
            fitSettingsToViewport();
            if (window.visualViewport) { window.visualViewport.addEventListener('resize', fitSettingsToViewport); window.visualViewport.addEventListener('scroll', fitSettingsToViewport); }
        }
        // لوحة مفاتيح الهاتف: نُحاذي النافذة مع الجزء المرئي من الشاشة كي يبقى زر الحفظ ظاهراً
        function fitSettingsToViewport() {
            const m = document.getElementById('settings-modal');
            if (!m || m.classList.contains('hidden')) return;
            const vv = window.visualViewport;
            if (vv && vv.height < window.innerHeight - 40) { m.style.top = vv.offsetTop + 'px'; m.style.height = vv.height + 'px'; m.style.bottom = 'auto'; }
            else { m.style.top = ''; m.style.height = ''; m.style.bottom = ''; }
            const d = document.getElementById('settings-dialog');
            if (d) d.style.maxHeight = vv ? Math.max(240, vv.height - 24) + 'px' : '';
        }
        let settingsDirty = false;
        function markSettingsDirty() { settingsDirty = true; }
        // force=true بعد الحفظ؛ وإلا يُسأل المستخدم قبل تجاهل تغييرات لم تُحفظ
        function closeSettingsModal(force) {
            const m = document.getElementById('settings-modal');
            if (m.classList.contains('hidden')) return;
            if (!force && settingsDirty && !confirm('لديك تغييرات لم تُحفظ. هل تريد تجاهلها وإغلاق الإعدادات؟')) return;
            settingsDirty = false;
            m.classList.add('hidden');
            m.classList.remove('flex');
            m.style.top = ''; m.style.height = ''; m.style.bottom = '';
            if (window.visualViewport) { window.visualViewport.removeEventListener('resize', fitSettingsToViewport); window.visualViewport.removeEventListener('scroll', fitSettingsToViewport); }
        }
        function saveGeneralSettings() {
            state.nickname = document.getElementById('setting-nickname').value.trim().slice(0, 40) || 'رفيق المحراب';
            const rawDays = document.getElementById('setting-days-left').value.trim();
            state.daysLeftManual = rawDays === '' ? null : Math.max(0, parseInt(rawDays, 10) || 0);
            // تواريخ الموسم (تُحفظ كتعديل فوق القيم الافتراضية)
            const base = ZadCalendar.getSeason(null, {});
            const fn = document.getElementById('setting-first-night').value;
            const nights = parseInt(document.getElementById('setting-nights').value, 10) === 29 ? 29 : 30;
            const ov = {};
            if (fn && ZadCalendar.parseISO(fn) && fn !== base.firstNightISO) ov.firstNightISO = fn;
            if (nights !== base.nights) ov.nights = nights;
            state.seasonOverrides = ov;
            // الليلة اليدوية: فارغ = تلقائي
            const rawNight = document.getElementById('setting-current-night').value.trim();
            const n = parseInt(rawNight, 10);
            state.currentNightManual = (n >= 1 && n <= nightsTotal()) ? n : null;
            // المرحلة: تلقائي أو يدوي
            const ph = document.getElementById('setting-phase').value;
            if (ph === 'auto') { state.phaseMode = 'auto'; syncSeasonState(); }
            else { state.phaseMode = 'manual'; state.phase = ph; }
            state.daysLeft = getEffectiveDaysLeft();
            syncSelfParticipant();
            saveState();
            // الموافقة على الإحصاءات تُطبَّق هنا فقط (لا عند مجرد تغيير المربع)
            const wantTel = document.getElementById('setting-telemetry').checked;
            if (wantTel !== canShareTelemetry()) setTelemetryConsent(wantTel);
            scheduleTelemetrySync();
            closeSettingsModal(true);
            renderApp();
            showToast('تم حفظ الإعدادات بنجاح');
        }

        // رقم الإصدار من المصدر الموحّد version.js (فارغ إن تعذّر تحميله فلا يظهر «undefined»)
        const APP_VERSION = (window.ZAD_VERSION && window.ZAD_VERSION.app) ? String(window.ZAD_VERSION.app) : '';

        /* ---------- حذف كل البيانات المحلية (مع تأكيد) ---------- */
        function deleteAllLocalData() {
            if (!confirm('سيتم حذف كل بياناتك المحفوظة على هذا الجهاز (الخطة والمراجعة والأوراد والإعدادات) ولا يمكن التراجع.\n\nهل صدّرت نسخة احتياطية؟ اضغط «موافق» للحذف أو «إلغاء» للتراجع.')) return;
            const devId = state.deviceId;
            if (window.cloudBridge && window.cloudBridge.deleteTelemetry && state.telemetryConsent === 'granted') window.cloudBridge.deleteTelemetry(devId);
            // المشغّل أولاً: كي لا يعيد حفظ موضع الاستماع أثناء إعادة تحميل الصفحة
            if (window.ZadAudio) { window.ZadAudio.setPrefs({ follow: false }); window.ZadAudio.close(); }
            try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(STORAGE_KEY + '_prev'); localStorage.removeItem('zad_audio_v1'); } catch (e) {}
            location.hash = '';
            location.reload();
        }

        function exportBackup() {
            const blob = new Blob([JSON.stringify({ ...state, _export: { app: 'zad-al-imam', version: APP_VERSION || 'unknown', at: new Date().toISOString() } }, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `zad-al-imam-backup-${todayKey()}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('تم تصدير النسخة الاحتياطية بنجاح');
        }
        function importBackup(e) {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(ev) {
                try {
                    const parsed = JSON.parse(ev.target.result);
                    // تحقق: كائن يحمل مفاتيح التطبيق المعروفة (وإلا فهو ملف غريب أو تالف)
                    const known = ['plan50Completed', 'retentionItems', 'juzStatus', 'academyRead', 'awradLog', 'phase', 'darkMode'];
                    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !known.some(k => k in parsed)) throw new Error('not a backup');
                    // نحتفظ بنسخة من الوضع الحالي قبل الاستبدال حتى لا يضيع شيء عند الخطأ
                    try { localStorage.setItem(STORAGE_KEY + '_prev', JSON.stringify(state)); } catch (e2) {}
                    delete parsed._export; delete parsed.adminPin;
                    state = migrateState(parsed);
                    saveState(); applyDarkMode(); syncSeasonState(); renderNavs(); renderApp(); closeSettingsModal(true);
                    showToast('تم استيراد النسخة الاحتياطية بنجاح');
                } catch (err) {
                    showToast('ملف النسخة الاحتياطية غير صالح، ولم يتغير شيء من بياناتك', 'warn');
                }
                e.target.value = '';
            };
            reader.readAsText(file);
        }

        /* ==========================================================================
           6.5 مقترحات الأئمة ولوحة الإشراف المتكاملة
           ========================================================================== */

        function openSuggestionModal() {
            document.getElementById('suggestion-modal').classList.remove('hidden');
            document.getElementById('suggestion-modal').classList.add('flex');
        }
        function closeSuggestionModal() {
            document.getElementById('suggestion-modal').classList.add('hidden');
            document.getElementById('suggestion-modal').classList.remove('flex');
        }
        function submitImamSuggestion() {
            const type = document.getElementById('sugg-type').value;
            const text = (document.getElementById('sugg-text').value || '').trim();
            if (!text) { showToast('يرجى كتابة نص المقترح أو الملاحظة', 'warn'); return; }
            const item = { id: 's_' + Date.now(), deviceId: state.deviceId, nickname: state.nickname, type, text, date: todayKey(), createdAtTs: Date.now(), reviewed: false };
            state.suggestions.unshift(item);
            saveState();
            if (window.cloudBridge) window.cloudBridge.pushSuggestion(item);
            document.getElementById('sugg-text').value = '';
            closeSuggestionModal();
            showToast('جزاك الله خيراً! تم إرسال رسالتك إلى لوحة الإشراف');
        }
        function updateAdminStatusBadge() {
            const badge = document.getElementById('admin-sync-badge');
            if (!badge) return;
            if (cloudConnected) {
                badge.innerHTML = '<span class="inline-block w-2 h-2 rounded-full bg-brand-500 ml-1"></span> متصل بـ Firebase (zad-al-imam) — تحديث حي عبر جميع الأجهزة';
                badge.className = 'text-[11px] font-bold text-brand-700 dark:text-brand-200';
            } else {
                badge.innerHTML = '<span class="inline-block w-2 h-2 rounded-full bg-goldsoft-500 ml-1"></span> وضع محلي احتياطي (غير متصل بالإنترنت حالياً)';
                badge.className = 'text-[11px] font-bold text-goldsoft-600 dark:text-goldsoft-400';
            }
        }

        /* لوحة الإدارة (≈25KB) في js/admin.js: تُحمَّل عند أول طلب فقط. الدالتان التاليتان واجهتان مؤقتتان تُستبدلان بالحقيقيتين بعد التحميل. */
        let _adminModulePromise = null, _adminModuleLoaded = false;
        function ensureAdminModule() {
            if (_adminModuleLoaded) return Promise.resolve(true);
            if (_adminModulePromise) return _adminModulePromise;
            _adminModulePromise = new Promise((resolve) => {
                const s = document.createElement('script');
                s.src = './js/admin.js';
                s.onload = () => { _adminModuleLoaded = true; resolve(true); };
                s.onerror = () => { _adminModulePromise = null; resolve(false); };
                document.head.appendChild(s);
            });
            return _adminModulePromise;
        }
        function openAdminAuthModal() {
            ensureAdminModule().then((ok) => { if (ok) openAdminAuthModal(); else showToast('تعذّر تحميل لوحة الإدارة. تحقق من الاتصال.', 'warn'); });
        }
        function renderAdminDashboard() { /* لا شيء قبل تحميل اللوحة؛ تُرسم عند فتحها */ }
