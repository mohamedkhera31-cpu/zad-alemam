        import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
        import { getAuth, signInAnonymously, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
        import { getDatabase, ref, set, update, get, onValue, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

        const firebaseConfig = {
            apiKey: "AIzaSyAirpVjA6w9x6rWYOLXUPhxj3pecYl8kg8",
            authDomain: "zad-al-imam.firebaseapp.com",
            databaseURL: "https://zad-al-imam-default-rtdb.europe-west1.firebasedatabase.app",
            projectId: "zad-al-imam",
            storageBucket: "zad-al-imam.firebasestorage.app",
            messagingSenderId: "779323114534",
            appId: "1:779323114534:web:878d7bbb9264e2be7d92e7",
            measurementId: "G-0CLKG354ZX"
        };

        let db = null;
        let auth = null;
        let cloudUser = null;
        let adminActive = false;
        let adminUnsubs = [];

        // السماح فقط بمعرّف يوتيوب صحيح (11 حرفاً) ونص مُنقّى — حماية من روابط/وسوم حقنتها جهة خارجية
        const YT_ID = /^[A-Za-z0-9_-]{11}$/;
        const cleanText = (v, max) => String(v === undefined || v === null ? '' : v).replace(/[<>"'`&]/g, '').slice(0, max || 200);

        async function initSilentCloud() {
            try {
                if (!auth) {
                    const app = initializeApp(firebaseConfig);
                    auth = getAuth(app);
                    db = getDatabase(app);
                }
                // لو كان هناك حساب مشرف محفوظ على الجهاز لا نستبدله بحساب مجهول
                if (auth.authStateReady) await auth.authStateReady();
                if (!auth.currentUser) await signInAnonymously(auth);
                cloudUser = auth.currentUser;
                if (!cloudUser) return;

                cloudConnected = true;
                updateAdminStatusBadge();

                // 1. إرسال النبضة الصامتة الأولى فور الاتصال
                // الخصوصية: لا يُرسل أي شيء عن المستخدم إلا بعد موافقته الصريحة (state.telemetryConsent === 'granted')
                if (typeof canShareTelemetry === 'function' && canShareTelemetry()) { // فشل مغلق
                    ensureDeviceIdentity();
                    const initialPayload = buildTelemetryPayload();
                    initialPayload.lastSeen = new Date().toISOString();
                    await pushTelemetry(initialPayload);
                }

                // 2. الاستماع الحي لتعديلات روابط الفيديوهات (videoOverrides)
                onValue(ref(db, 'videoOverrides'), (snap) => {
                    const data = snap.val();
                    if (data && typeof data === 'object') {
                        let changed = false;
                        Object.values(data).forEach(item => {
                            const day = item && Number(item.dayNumber);
                            if (item && Number.isInteger(day) && day >= 1 && day <= 50 && YT_ID.test(String(item.youtubeId || ''))) {
                                state.videoOverrides[day] = {
                                    dayNumber: day,
                                    youtubeId: item.youtubeId,
                                    title: cleanText(item.title, 200),
                                    speaker: cleanText(item.speaker, 100),
                                    duration: cleanText(item.duration, 20),
                                    track: cleanText(item.track, 100)
                                };
                                changed = true;
                            }
                        });
                        if (changed) {
                            saveState();
                            if (state.page === 'plan50') renderApp();
                        }
                    }
                }, () => {});

                // 3. الاستماع الحي لعدّاد ساحة تسابق الختمات الجماعية (circleStats)
                onValue(ref(db, 'circleStats/users'), (snap) => {
                    const d = snap.val();
                    if (d && typeof d === 'object') {
                        let p = 0, k = 0, du = 0;
                        Object.values(d).forEach(u => { if (u && typeof u === 'object') { p += Number(u.parts) || 0; k += Number(u.khatmas) || 0; du += Number(u.duas) || 0; } });
                        state.circleStats.totalParts = Math.max(state.circleStats.totalParts, p);
                        state.circleStats.totalKhatmas = Math.max(state.circleStats.totalKhatmas, k);
                        state.circleStats.totalDuas = Math.max(state.circleStats.totalDuas, du);
                        saveState();
                        if (state.page === 'awrad') renderApp();
                    }
                }, () => {});

                // 4. إن كان على الجهاز حساب مشرف سابق: نفعّل مراقبة لوحة الإشراف بعد التأكد من الصلاحية
                if (!cloudUser.isAnonymous) {
                    const ok = await verifyAdminAccess();
                    if (ok) attachAdminListeners();
                }
            } catch (e) {
                cloudConnected = false;
                updateAdminStatusBadge();
            }
        }

        // لا يُعتبر المستخدم مشرفاً إلا إذا سمحت قواعد Firebase له بقراءة telemetry
        async function verifyAdminAccess() {
            try {
                await get(ref(db, 'telemetry'));
                adminActive = true;
                return true;
            } catch (e) {
                adminActive = false;
                return false;
            }
        }

        function attachAdminListeners() {
            detachAdminListeners();
            // الاستماع الحي لبيانات التتبع الصامت (telemetry)
            adminUnsubs.push(onValue(ref(db, 'telemetry'), (snap) => {
                const data = snap.val();
                const list = (data && typeof data === 'object') ? Object.values(data) : [];
                list.sort((a, b) => (b.lastActiveTs || 0) - (a.lastActiveTs || 0));
                cloudTelemetryList = list;
                if (!document.getElementById('admin-modal')?.classList.contains('hidden')) {
                    renderAdminDashboard();
                }
            }, () => {}));
            // الاستماع الحي لصندوق مقترحات الأئمة (suggestions)
            adminUnsubs.push(onValue(ref(db, 'suggestions'), (snap) => {
                const data = snap.val();
                if (data && typeof data === 'object') {
                    const list = Object.values(data);
                    list.sort((a, b) => (b.createdAtTs || 0) - (a.createdAtTs || 0));
                    cloudSuggestionsList = list;
                    if (!document.getElementById('admin-modal')?.classList.contains('hidden')) {
                        renderAdminDashboard();
                    }
                }
            }, () => {}));
        }

        function detachAdminListeners() {
            adminUnsubs.forEach(fn => { try { fn(); } catch (e) {} });
            adminUnsubs = [];
        }

        const AUTH_MESSAGES = {
            'auth/invalid-credential': 'البريد أو كلمة المرور غير صحيحة',
            'auth/wrong-password': 'البريد أو كلمة المرور غير صحيحة',
            'auth/user-not-found': 'البريد أو كلمة المرور غير صحيحة',
            'auth/invalid-email': 'صيغة البريد الإلكتروني غير صحيحة',
            'auth/too-many-requests': 'محاولات كثيرة، انتظر قليلاً ثم أعد المحاولة',
            'auth/network-request-failed': 'تعذّر الاتصال بالإنترنت'
        };

        async function adminSignIn(email, password) {
            try {
                if (!auth) await initSilentCloud();
                if (!auth) return { ok: false, message: 'تعذّر الاتصال بالخدمة السحابية' };
                const cred = await signInWithEmailAndPassword(auth, email, password);
                cloudUser = cred.user;
                cloudConnected = true;
                if (!(await verifyAdminAccess())) {
                    // حساب صحيح لكنه ليس المشرف المعتمد في القواعد
                    await signOut(auth);
                    await signInAnonymously(auth);
                    cloudUser = auth.currentUser;
                    return { ok: false, message: 'هذا الحساب ليس مشرفاً معتمداً' };
                }
                attachAdminListeners();
                updateAdminStatusBadge();
                return { ok: true };
            } catch (e) {
                return { ok: false, message: AUTH_MESSAGES[e && e.code] || 'تعذّر تسجيل الدخول' };
            }
        }

        async function adminSignOut() {
            detachAdminListeners();
            adminActive = false;
            cloudTelemetryList = [];
            cloudSuggestionsList = [];
            try {
                if (auth) {
                    await signOut(auth);
                    await signInAnonymously(auth);
                    cloudUser = auth.currentUser;
                }
            } catch (e) {}
        }

        async function pushTelemetry(payload) {
            if (typeof canShareTelemetry !== 'function' || !canShareTelemetry()) return;
            if (!cloudUser || !db || !payload?.deviceId) return;
            try {
                payload.lastSeen = new Date().toISOString();
                payload.uid = cloudUser.uid; // تربط القواعد سجل الجهاز بحساب المصادقة الذي أنشأه
                await set(ref(db, 'telemetry/' + payload.deviceId), payload);
            } catch (e) { /* فشل صامت لا يؤثر على تجربة الإمام */ }
        }

        async function pushSuggestion(item) {
            if (!cloudUser || !db || !item?.id) return;
            try {
                await set(ref(db, 'suggestions/' + item.id), item);
            } catch (e) {}
        }

        async function markSuggestionReviewed(id) {
            if (!cloudUser || !db || !id) return;
            try {
                await update(ref(db, 'suggestions/' + id), { reviewed: true });
            } catch (e) {}
        }

        async function saveVideoOverride(dayNum, payload) {
            if (!cloudUser || !db) return;
            try {
                await set(ref(db, 'videoOverrides/day_' + dayNum), payload);
            } catch (e) {}
        }

        // حذف سجل هذا الجهاز من الخادم (عند سحب الموافقة أو حذف البيانات)
        async function deleteTelemetry(deviceId) {
            if (!cloudUser || !db || !/^imam_[a-z0-9]{4,20}$/.test(String(deviceId || ''))) return false;
            try { await set(ref(db, 'telemetry/' + deviceId), null); return true; } catch (e) { return false; }
        }

        // عدّاد الحلقة: لكل مستخدم عقدته circleStats/users/<uid>؛ القواعد تحدّ الزيادة لكل كتابة وتفرض ≥5 ثوانٍ بين كتابتين،
        // لذا تُجمَّع الزيادات محلياً وتُرسل دفعة واحدة كل ~6 ثوانٍ (وتبقى معلّقة إن فشل الإرسال).
        let pendingCircle = { totalParts: 0, totalKhatmas: 0, totalDuas: 0 };
        let circleTimer = null;
        function incrementCircle(delta) {
            if (typeof canShareTelemetry !== 'function' || !canShareTelemetry()) return; // عدّاد الحلقة الجماعي اختياري
            if (!cloudUser || !db) return;
            ['totalParts', 'totalKhatmas', 'totalDuas'].forEach(k => { pendingCircle[k] += Number(delta && delta[k]) || 0; });
            if (!circleTimer) circleTimer = setTimeout(flushCircle, 6000);
        }
        async function flushCircle() {
            circleTimer = null;
            if (!cloudUser || !db) return;
            const take = { ...pendingCircle };
            pendingCircle = { totalParts: 0, totalKhatmas: 0, totalDuas: 0 };
            // القواعد: ≤30 جزءاً/دعاء و≤5 ختمات لكل كتابة؛ الباقي يُرسل في الدفعة التالية
            const send = { totalParts: Math.min(take.totalParts, 30), totalKhatmas: Math.min(take.totalKhatmas, 5), totalDuas: Math.min(take.totalDuas, 30) };
            ['totalParts', 'totalKhatmas', 'totalDuas'].forEach(k => { pendingCircle[k] += take[k] - send[k]; });
            if (!send.totalParts && !send.totalKhatmas && !send.totalDuas) return;
            try {
                await runTransaction(ref(db, 'circleStats/users/' + cloudUser.uid), (cur) => {
                    const c = cur || { parts: 0, khatmas: 0, duas: 0 };
                    return { parts: (c.parts || 0) + send.totalParts, khatmas: (c.khatmas || 0) + send.totalKhatmas, duas: (c.duas || 0) + send.totalDuas, ts: serverTimestamp() };
                });
            } catch (e) {
                ['totalParts', 'totalKhatmas', 'totalDuas'].forEach(k => { pendingCircle[k] += send[k]; });
            }
            if ((pendingCircle.totalParts || pendingCircle.totalKhatmas || pendingCircle.totalDuas) && !circleTimer) circleTimer = setTimeout(flushCircle, 6000);
        }

        // تصفير بيانات الاختبار السحابية (للمشرف فقط وبزر صريح): حذف كل سجل جهاز ثم عدّاد الحلقة.
        // الحذف يتم لكل سجل على حدة لأن القواعد لا تسمح بالكتابة على عقدة telemetry كاملة.
        async function resetAllStats() {
            if (!cloudUser || !db || !adminActive) return { ok: false };
            try {
                const snap = await get(ref(db, 'telemetry'));
                const ids = Object.keys(snap.val() || {});
                for (const id of ids) await set(ref(db, 'telemetry/' + id), null);
                await set(ref(db, 'circleStats'), null);
                cloudTelemetryList = [];
                return { ok: true, n: ids.length };
            } catch (e) { return { ok: false }; }
        }

        async function refreshAll() {
            if (!cloudUser || !db || !adminActive) return;
            try {
                const [telSnap, sugSnap] = await Promise.all([
                    get(ref(db, 'telemetry')),
                    get(ref(db, 'suggestions'))
                ]);
                const tData = telSnap.val();
                const tList = (tData && typeof tData === 'object') ? Object.values(tData) : [];
                tList.sort((a, b) => (b.lastActiveTs || 0) - (a.lastActiveTs || 0));
                cloudTelemetryList = tList;
                const sData = sugSnap.val();
                if (sData && typeof sData === 'object') {
                    const sList = Object.values(sData);
                    sList.sort((a, b) => (b.createdAtTs || 0) - (a.createdAtTs || 0));
                    cloudSuggestionsList = sList;
                }
            } catch (e) {}
        }

        window.cloudBridge = {
            pushTelemetry,
            deleteTelemetry,
            pushSuggestion,
            markSuggestionReviewed,
            saveVideoOverride,
            incrementCircle,
            resetAllStats,
            refreshAll,
            adminSignIn,
            adminSignOut,
            isAdmin: () => adminActive
        };

        initSilentCloud();
