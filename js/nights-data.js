        /* ==========================================================================
           7. التشغيل المبدئي عند تحميل الصفحة
           ========================================================================== */
        /* ==========================================================================
           6.8 محمّل ملفات الأجزاء التلقائي (Auto-load JSON من نفس المجلد + التخزين المؤقت)
           ========================================================================== */
        const NIGHT_BATCH_FILES = [
            'nights-1-5-updated.json',
            'nights-6-10-updated.json',
            'nights-11-15-updated.json',
            'nights-16-20-updated.json',
            'nights-21-25-updated.json',
            'nights-26-30-updated.json'
        ];
        const EXTERNAL_CACHE_KEY = 'zad_al_imam_external_batches_v1';

        const _externalMerged = [];
        function mergeNightBatchJson(batchJson, isEmbedded) {
            if (!batchJson || !Array.isArray(batchJson.nights)) return 0;
            let count = 0;
            batchJson.nights.forEach(item => {
                const num = Number(item.juzNumber || item.nightNumber);
                if (!num || num < 1 || num > 30) return;
                const existing = NIGHTS_DATA[num] || {};
                const surahsStr = Array.isArray(item.surahs) ? item.surahs.join('، ') : (item.surahs || existing.surahs || '');
                const mappedWords = Array.isArray(item.rareWords) ? item.rareWords.map(w => ({
                    word: w.word,
                    meaning: w.surah ? `${w.meaning} (${w.surah}: ${w.ayah}).` : w.meaning
                })) : (existing.rareWords || []);
                const mappedAsbab = Array.isArray(item.asbabAlNuzul) ? item.asbabAlNuzul.map(a => ({
                    ayah: a.ayahRef || a.ayah || '',
                    text: a.summary || a.text || '',
                    ref: a.reference || a.ref || ''
                })) : (Array.isArray(item.asbab) ? item.asbab : (existing.asbab || []));

                NIGHTS_DATA[num] = {
                    ...existing,
                    nightNumber: num,
                    juzNumber: num,
                    title: item.title || existing.title || `الليلة ${num} — الجزء ${num}`,
                    surahs: surahsStr,
                    objectives: Array.isArray(item.objectives) ? item.objectives : existing.objectives,
                    tafsirSections: Array.isArray(item.tafsirSections) ? item.tafsirSections : existing.tafsirSections,
                    rareWords: mappedWords,
                    asbab: mappedAsbab,
                    reflections: Array.isArray(item.reflections) ? item.reflections : existing.reflections,
                    khutbah: item.khutbah || existing.khutbah,
                    quiz: Array.isArray(item.quiz) ? item.quiz : existing.quiz
                };
                count++;
            });
            if (count > 0 && !isEmbedded) _externalMerged.push(batchJson);
            return count;
        }

        // دمج النسخة الموثّقة للدفعة الثانية (الأجزاء 6-10) مباشرةً كاحتياطي فوري للعمل بدون إنترنت

        /* تحميل الدفعات المدمجة (≈460KB) عند أول حاجة فقط؛ تبقى متاحة دون إنترنت لأن SW يخزّنها مسبقاً */
        let _embeddedNightsPromise = null, _embeddedNightsLoaded = false;
        function ensureEmbeddedNights() {
            if (_embeddedNightsPromise) return _embeddedNightsPromise;
            _embeddedNightsPromise = ensureRamadanModule().then((rok) => rok && new Promise((resolve) => {
                const s = document.createElement('script');
                s.src = './js/nights-embedded.js';
                s.onload = () => {
                    // الملفات الخارجية/المستوردة (إن وُجدت) تتقدم على المدمج كما كان سابقاً
                    _externalMerged.slice().forEach((b) => mergeNightBatchJson(b, true));
                    _embeddedNightsLoaded = true; resolve(true);
                };
                s.onerror = () => { _embeddedNightsPromise = null; resolve(false); };
                document.head.appendChild(s);
            }));
            _embeddedNightsPromise.then((ok) => { if (!ok) _embeddedNightsPromise = null; });
            return _embeddedNightsPromise;
        }

