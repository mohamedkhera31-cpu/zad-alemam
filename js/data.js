        /* ==========================================================================
           1. البيانات العلمية الثابتة (خطة الـ 50 يوماً + أكاديمية التأهيل + ليالي رمضان 1 إلى 10 + التهجد + المسجد + الأذكار)
           ========================================================================== */

        const PLAN_50_PHASES = [
            { id: 1, title: 'المرحلة الأولى: التخلية وتجديد النية', start: 1, end: 10 },
            { id: 2, title: 'المرحلة الثانية: ترسيخ الإخلاص والتوبة', start: 11, end: 20 },
            { id: 3, title: 'المرحلة الثالثة: الخشوع والتدبر وضبط الأداء', start: 21, end: 30 },
            { id: 4, title: 'المرحلة الرابعة: المراقبة واليقين وتثبيت المحفوظ', start: 31, end: 40 },
            { id: 5, title: 'المرحلة الخامسة: الاستعداد النهائي لدخول المحراب', start: 41, end: 50 }
        ];

        const PLAN_50_VIDEOS = {
            1:  { youtubeId: 'yYoAkp96uNE', speaker: 'د. أحمد عبد المنعم', track: 'القرآن والصلاة والاستعداد لرمضان', title: 'كيف تستعد من الآن لرمضان؟.. أسرار الاستعداد في رجب وشعبان', duration: '1:08' },
            2:  { youtubeId: 'EvnGxEeOc5o', speaker: 'الشيخ أمجد سمير', track: 'الاستعداد القلبي والتوبة والمحاسبة', title: 'الاستعداد لرمضان (القناة الرسمية)', duration: '1:06' },
            4:  { youtubeId: 'FvDS6wCyAV4', speaker: 'الشيخ د. خالد بن عثمان السبت', track: 'أعمال القلوب وطرق التدبر', title: 'أعمال القلوب | منزلة القلب', duration: '1:30' },
            7:  { youtubeId: 'j92OZJp6rJs', speaker: 'د. أحمد عبد المنعم', track: 'القرآن والصلاة والاستعداد لرمضان', title: 'عبادة الترك قبل دخول رمضان', duration: '0:50' },
            10: { youtubeId: '6feLuwGzFCw', speaker: 'الشيخ د. خالد بن عثمان السبت', track: 'أعمال القلوب وطرق التدبر', title: 'أعمال القلوب | الإخلاص (١)', duration: '1:24' },
            12: { youtubeId: 'CDAH-O-zo2E', speaker: 'الشيخ أمجد سمير', track: 'الاستعداد القلبي والتوبة والمحاسبة', title: '٤ أعمال تقرّبك من الله في رجب وتُهيئ قلبك لرمضان', duration: '0:56' },
            14: { youtubeId: 'KMi0k2OWKJw', speaker: 'د. أحمد عبد المنعم', track: 'القرآن والصلاة والاستعداد لرمضان', title: 'أثر الصلاة في زيادة الإيمان (إنه القرآن)', duration: '0:46' },
            18: { youtubeId: 'ohBYjwHZqyI', speaker: 'الشيخ د. خالد بن عثمان السبت', track: 'أعمال القلوب وطرق التدبر', title: 'أعمال القلوب | الإخلاص (٣)', duration: '1:14' },
            20: { youtubeId: 'aCFez-PtOKw', speaker: 'الشيخ أمجد سمير', track: 'الاستعداد القلبي والتوبة والمحاسبة', title: 'منزلة التوبة (١) — من سلسلة الاستعداد لرمضان (القناة الرسمية)', duration: '1:20' },
            22: { youtubeId: 'XRIjJ2ujkNc', speaker: 'د. أحمد عبد المنعم', track: 'القرآن والصلاة والاستعداد لرمضان', title: 'كيف نتدبر القرآن؟ (إنه القرآن)', duration: '0:16' },
            25: { youtubeId: 'x5A1FjlBR-s', speaker: 'الشيخ د. خالد بن عثمان السبت', track: 'أعمال القلوب وطرق التدبر', title: 'أعمال القلوب | الخشوع', duration: '1:28' },
            28: { youtubeId: 'tle7HHrKkPg', speaker: 'الشيخ أمجد سمير', track: 'الاستعداد القلبي والتوبة والمحاسبة', title: 'منزلة المحاسبة — الدرس الأول (القناة الرسمية)', duration: '1:06' },
            30: { youtubeId: 'r4kBVDimcTg', speaker: 'د. أحمد عبد المنعم', track: 'القرآن والصلاة والاستعداد لرمضان', title: 'خطوات عملية | شهر رمضان الذي أنزل فيه القرآن (إنه القرآن)', duration: '0:17' },
            33: { youtubeId: 'gzrBSEVUeio', speaker: 'الشيخ د. خالد بن عثمان السبت', track: 'أعمال القلوب وطرق التدبر', title: 'أعمال القلوب | المراقبة', duration: '1:34' },
            36: { youtubeId: 'H6eSb1eQcTc', speaker: 'الشيخ أمجد سمير', track: 'الاستعداد القلبي والتوبة والمحاسبة', title: 'منزلة المحاسبة — الدرس الثاني (القناة الرسمية)', duration: '1:04' },
            38: { youtubeId: 'oFW1EJKMwUU', speaker: 'الشيخ د. خالد بن عثمان السبت', track: 'أعمال القلوب وطرق التدبر', title: 'أعمال القلوب | اليقين (١)', duration: '1:31' },
            40: { youtubeId: 'kHK5N8YciPk', speaker: 'د. أحمد عبد المنعم', track: 'القرآن والصلاة والاستعداد لرمضان', title: 'التغيير في رمضان (إنه القرآن)', duration: '0:36' },
            44: { youtubeId: 'dCmyHtivTao', speaker: 'الشيخ د. خالد بن عثمان السبت', track: 'أعمال القلوب وطرق التدبر', title: 'كيف نتدبر القرآن (٢): طرق التدبر', duration: '1:01' },
            47: { youtubeId: 'H9SXCa8s58w', speaker: 'د. أحمد عبد المنعم', track: 'القرآن والصلاة والاستعداد لرمضان', title: 'رمضان والقرآن | لقاء شامل (رمضان كاست)', duration: '2:11' },
            49: { youtubeId: '1EuUzHjantk', speaker: 'الشيخ أمجد سمير', track: 'الاستعداد القلبي والتوبة والمحاسبة', title: 'إصلاح النفس والقلب', duration: '0:25' }
        };

        const PLAN_50_CARDS = {
            3: 'heart_01', 5: 'voice_01', 6: 'fiqh_01', 9: 'heart_02', 11: 'voice_02',
            15: 'fiqh_02', 17: 'heart_03', 19: 'voice_03', 23: 'fiqh_03', 26: 'voice_04',
            29: 'heart_04', 32: 'fiqh_04', 35: 'voice_05', 39: 'fiqh_05', 42: 'voice_06',
            45: 'fiqh_06', 48: 'heart_05'
        };

        const ARABIC_WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

        function getPlan50Days() {
            const start = ZadCalendar.parseISO(getSeasonCfg().planStartISO);
            const days = [];
            let juzCounter = 1;
            for (let i = 1; i <= 50; i++) {
                const d = new Date(start);
                d.setDate(start.getDate() + (i - 1));
                const iso = localIso(d);
                const weekday = ARABIC_WEEKDAYS[d.getDay()];
                const phaseObj = PLAN_50_PHASES.find(p => i >= p.start && i <= p.end) || PLAN_50_PHASES[0];
                const override = state && state.videoOverrides ? state.videoOverrides[i] : null;
                const baseVideo = PLAN_50_VIDEOS[i] || null;
                const video = override ? { ...baseVideo, ...override } : baseVideo;
                const cardId = PLAN_50_CARDS[i] || null;

                let reviewTask = ''; let reviewJuz = null;
                if (i % 7 === 0) {
                    reviewTask = 'يوم تثبيت أسبوعي: مراجعة جميع المواضع المسجلة في دفتر التثبيت الذكي';
                } else if (i === 49) {
                    reviewTask = 'مراجعة ختامية لأهم المتشابهات والمواضع الحرجة في دفتر التثبيت';
                } else if (i === 50) {
                    reviewJuz = 1;
                    reviewTask = 'مراجعة الجزء الأول وتفسيره الميسر وغريب كلماته استعداداً لليلة التراويح الأولى';
                } else if (juzCounter <= 30) {
                    reviewJuz = juzCounter;
                    reviewTask = `مراجعة الجزء ${juzCounter} مع تسجيل أي مواضع متفلتة أو متشابهات في دفتر التثبيت`;
                    juzCounter++;
                } else {
                    const pairStart = ((i - 36) * 2) % 28 + 1;
                    reviewJuz = pairStart;
                    reviewTask = `مراجعة سريعة للجزأين ${pairStart} و${pairStart + 1} مع اختبار ربط أوائل الأرباع`;
                }

                days.push({
                    dayNumber: i,
                    date: iso,
                    weekday,
                    phaseId: phaseObj.id,
                    phaseTitle: phaseObj.title,
                    video,
                    cardId,
                    reviewTask,
                    reviewJuz
                });
            }
            return days;
        }

        // تنسيق التاريخ بالتوقيت المحلي (toISOString كان يُرجع اليوم السابق في المناطق الشرقية من UTC)
        function localIso(d) {
            return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        }
        function localTodayKey() { return localIso(new Date()); }
        /* ---------- الموسم والتقويم (المصدر الموحد: calendar.js) ---------- */
        function getSeasonCfg() { return ZadCalendar.getSeason(null, state && state.seasonOverrides); }
        function getSeasonStatus() { return ZadCalendar.seasonStatus(getSeasonCfg(), new Date()); }
        const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
        function arabicDateLong(iso) {
            const d = ZadCalendar.parseISO(iso);
            return ARABIC_WEEKDAYS[d.getDay()] + ' ' + d.getDate() + ' ' + AR_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
        }
        function nightsTotal() { return getSeasonCfg().nights; }
        // الليلة الحالية: يدوية إن حدّدها المستخدم، وإلا تُحسب من التاريخ المحلي. قبل رمضان = 1 (للمعاينة)، وبعده = آخر ليلة.
        function getCurrentNight() {
            const total = nightsTotal();
            const man = state.currentNightManual;
            if (man) return Math.min(total, Math.max(1, man));
            const st = getSeasonStatus();
            if (st.state === 'ramadan') return st.night;
            if (st.state === 'after') return total;
            return 1;
        }
        function isRamadanNow() { return getSeasonStatus().state === 'ramadan'; }
        // مزامنة المرحلة مع التاريخ ما لم يختر المستخدم المرحلة يدوياً
        function syncSeasonState() {
            let changed = false;
            if (state.phaseMode !== 'manual') {
                const st = getSeasonStatus();
                const want = (st.state === 'ramadan' || st.state === 'after') ? 'ramadan' : 'pre_ramadan';
                if (state.phase !== want) { state.phase = want; changed = true; }
            }
            if (changed) saveState();
            return changed;
        }

        // حالة اليوم الحالي بالنسبة للخطة: before (لم تبدأ) | during (يوم N) | after (انتهت)
        function getPlanStatus() {
            const cfg = getSeasonCfg();
            const diff = ZadCalendar.diffDays(todayKey(), cfg.planStartISO);
            if (diff < 0) return { state: 'before', daysUntil: -diff, day: 0 };
            if (diff >= cfg.planDays) return { state: 'after', daysSince: diff - cfg.planDays + 1, day: cfg.planDays };
            return { state: 'during', day: diff + 1 };
        }
        function arabicDaysPhrase(n) {
            if (n === 1) return 'يوم واحد';
            if (n === 2) return 'يومين';
            if (n >= 3 && n <= 10) return n + ' أيام';
            return n + ' يوماً';
        }
        // رسالة واضحة عندما يكون التاريخ خارج مدى الخطة (بدل أرقام غريبة)
        function planStatusMessage(st) {
            if (st.state === 'before') {
                return st.daysUntil === 1
                    ? 'تبدأ خطة الـ 50 يوماً غداً ' + arabicDateLong(getSeasonCfg().planStartISO) + '.'
                    : 'لم تبدأ الخطة بعد — تبدأ ' + arabicDateLong(getSeasonCfg().planStartISO) + ' (بعد ' + arabicDaysPhrase(st.daysUntil) + ').';
            }
            if (st.state === 'after') {
                return 'انتهت مدة خطة الـ 50 يوماً' + (st.daysSince > 1 ? ' منذ ' + arabicDaysPhrase(st.daysSince - 0) : '') + '. يمكنك الرجوع إلى أي يوم لإتمامه، أو متابعة ليالي رمضان.';
            }
            return '';
        }

        function getCurrentPlanDayNumber() {
            const diffDays = ZadCalendar.diffDays(todayKey(), getSeasonCfg().planStartISO) + 1;
            if (diffDays < 1) return 1;
            if (diffDays > 50) return 50;
            return diffDays;
        }

        const LICENSE_POLICIES = {
            open: { label: 'متاح ومفتوح شرعياً', cls: 'bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-900/30 dark:text-brand-200 dark:border-brand-700/50' },
            official: { label: 'مصدر رسمي موثق', cls: 'bg-skysoft-50 text-skysoft-600 border-skysoft-200 dark:bg-skysoft-600/20 dark:text-skysoft-100 dark:border-skysoft-600/40' },
            reference: { label: 'مرجع علمي للشراء', cls: 'bg-goldsoft-50 text-goldsoft-600 border-goldsoft-200 dark:bg-goldsoft-600/20 dark:text-goldsoft-400 dark:border-goldsoft-600/40' }
        };

        const ACADEMY_DATA = [
            {
                id: 'voice',
                title: 'الأداء الصوتي وحفظ الحنجرة',
                cards: [
                    {
                        id: 'voice_01', title: 'الترطيب والتغذية بين المغرب والعشاء', readTime: 3,
                        summary: 'سلامة الأحبال الصوتية في ليالي رمضان تبدأ من عادات الأكل والشرب قبل الوقوف في المحراب.',
                        sections: [
                            { heading: 'ما يُعين الصوت ويرطّب الحلق', points: ['شرب الماء الفاتر على دفعات صغيرة منذ الإفطار وحتى العشاء.', 'ملعقة عسل طبيعي أو مشروب اليانسون الدافئ قبل الصلاة بنصف ساعة.', 'الاعتدال في طعام الإفطار؛ فامتلاء المعدة يضغط على الحجاب الحاجز ويُقصّر النَفَس.'] },
                            { heading: 'ما يُجهد الصوت ويُنبغى تجنبه', points: ['المشروبات المثلجة جداً والمشروبات الغازية قبل الصلاة.', 'الأطعمة الحارة والمقليات الثقيلة ومشتقات الألبان الكثيفة التي تزيد البلغم.'] }
                        ],
                        highlight: { type: 'قاعدة ذهبية', text: 'ابدأ التراويح برطوبة كافية ومعدة خفيفة؛ يأتِك الصوت سلساً بلا تكلّف.' }
                    },
                    {
                        id: 'voice_02', title: 'الإحماء الصوتي الهادئ قبل المحراب', readTime: 2,
                        summary: 'الأحبال الصوتية عضلات دقيقة تحتاج لتهيئة هادئة قبل الجهر بالقراءة لمدة ساعة أو أكثر.',
                        sections: [
                            { heading: 'تمرين الدقيقتين قبل الخروج للمسجد', points: ['التنفس العميق الهادئ من الأنف وإخراجه ببطء ثلاث مرات.', 'الهمهمة الخفيفة (حرف الميم بصوت ناعم) لتدفئة الحنجرة دون ضغط.', 'قراءة أول صفحتين من ورد الليلة بصوت متوسط مريح لضبط المخارج.'] }
                        ],
                        highlight: { type: 'تنبيه عملي', text: 'لا تدخل في الطبقة العالية منذ الركعة الأولى؛ تدرّج بالصوت بهدوء.' }
                    },
                    {
                        id: 'voice_03', title: 'التنفس البطني وإدارة النَفَس في الآيات الطوال', readTime: 3,
                        summary: 'النَفَس الصحيح هو الوقود الذي يحمل التلاوة الخاشعة دون انقطاع مفاجئ أو إرهاق للصدر.',
                        sections: [
                            { heading: 'تقنية التنفس البطني (الحجاب الحاجز)', points: ['عند الشهيق يتمدد البطن للأمام برفق دون رفع الكتفين.', 'توزيع الهواء بتوازن على طول الآية وعدم تفريغ النَفَس في بدايتها.', 'التخطيط المسبق لمواضع الوقف الحسن في الآيات الطوال كآية الدَين.'] }
                        ]
                    },
                    {
                        id: 'voice_04', title: 'الطبقة الصوتية وضبط لاقط الصوت (الميكروفون)', readTime: 3,
                        summary: 'اختيار الطبقة الطبيعية وضبط الصوتيات يوفر 50% من جهد الإمام ويمنح المصلين خشوعاً ووضوحاً.',
                        sections: [
                            { heading: 'ضوابط عملية في المحراب', points: ['اقرأ بطبقتك الوسطى الطبيعية وتجنّب تقليد طبقات حادة لا تناسب حنجرتك.', 'اترك مسافة كفّ تقريباً بين الفم ولاقط الصوت مع خفض الصدى المبالغ فيه.', 'تأكد من تجربة الصوت قبل إقامة العشاء بدقائق لتفادي التشويش.'] }
                        ]
                    },
                    {
                        id: 'voice_05', title: 'أخطاء شائعة تُتلف صوت الإمام', readTime: 2,
                        summary: 'بعض العادات اليومية تسبب بحة الصوت وتقصفه قبل منتصف الشهر، وتجنبها يحفظ أداءك لآخر رمضان.',
                        sections: [
                            { heading: 'احذر هذه الممارسات', points: ['النحنحة المتكررة بقوة (تضرب الأحبال الصوتية ببعضها) — استبدلها برشفة ماء أو بلع الريق.', 'الهمس المجهد أو الصراخ في الحديث اليومي بعد التراويح.', 'السهر المفرط وقلة النوم؛ فالأحبال الصوتية تتعافى بالنوم الكافي.'] }
                        ]
                    },
                    {
                        id: 'voice_06', title: 'روتين الاستشفاء الصوتي وإشارات التوقف', readTime: 2,
                        summary: 'العناية بالصوت بعد الصلاة لا تقل أهمية عن التحضير قبلها، خاصة مع دخول العشر الأواخر.',
                        sections: [
                            { heading: 'بعد الفراغ من التراويح', points: ['الصمت الصوتي لمدة 20-30 دقيقة بعد الصلاة لإراحة الحنجرة.', 'استنشاق بخار الماء الدافئ أو شرب مشروب دافئ خالٍ من الكافيين.', 'عند الإحساس بألم حاد أو بحة مستمرة، استعن بإمام شريك وامنح صوتك راحة.'] }
                        ]
                    }
                ],
                resources: [
                    { title: 'مخارج الحروف وصفاتها (تأصيل الأداء الصوتي)', author: 'د. أيمن رشدي سويد', type: 'مادة مرئية وعلمية', policy: 'official', note: 'مرجع أساس لضبط المخارج وإخراج الحروف بلا تكلف يُجهد الحنجرة.' },
                    { title: 'إرشادات العناية بصوت القارئ والمحاضر', author: 'أكاديمية الصوتيات والطبية الوقائية', type: 'دليل إرشادي', policy: 'open', note: 'مبادئ طبية ميسرة للوقاية من إجهاد الأحبال الصوتية في مواسم القراءة المكثفة.' }
                ]
            },
            {
                id: 'heart',
                title: 'أعمال القلوب والإخلاص',
                cards: [
                    {
                        id: 'heart_01', title: 'الإخلاص.. أصل القبول في المحراب', readTime: 3,
                        summary: 'الوقوف بين يدي الله إماماً للمسلمين شرف عظيم، وامتحان دقيق للنية والصدق.',
                        sections: [
                            { heading: 'معالم الإخلاص للإمام', points: ['استحضار أنك تبلغ كلام الله وتناجي ربك، لا تعرض صوتك على الناس.', 'استواء حالك في الإتقان والخشوع سواء كان خلفك صف واحد أو مئات المصلين.', 'الدعاء قبل الصلاة: «اللهم إني أعوذ بك أن أشرك بك شيئاً أعلمه وأستغفرك لما لا أعلمه».'] }
                        ],
                        highlight: { type: 'أثر سلفي', text: 'قال الفضيل بن عياض: «ترك العمل من أجل الناس رياء، والعمل من أجل الناس شرك، والإخلاص أن يعافيك الله منهما».' }
                    },
                    {
                        id: 'heart_02', title: 'تجديد النية قبل كل ليلة', readTime: 2,
                        summary: 'النية تتقلب سريعاً وتحتاج إلى تعاهد يومي قبل كل تكبيرة إحرام.',
                        sections: [
                            { heading: 'خطوات تجديد النية', points: ['اجعل نيتك متعددة: إحياء سنة القيام، إعانة المصلين على سماع القرآن، والتدبر الشخصي.', 'استشعر التبرؤ من الحول والقوة؛ فالتوفيق في الحفظ وحسن الأداء محض فضل من الله.'] }
                        ]
                    },
                    {
                        id: 'heart_03', title: 'علاج العُجب وحب الثناء', readTime: 3,
                        summary: 'ثناء المصلين على صوت الإمام ابتلاء لطيف يحتاج إلى حكمة وتواضع لحفظ الأجر.',
                        sections: [
                            { heading: 'كيف تتعامل مع مدح الناس؟', points: ['إذا أثنى عليك مصلٍّ، فقل بصدق: «اللهم لا تؤاخذني بما يقولون، واغفر لي ما لا يعلمون».', 'لا تتابع نظرات الإعجاب ولا تنتظر كلمات الثناء بعد التسليم.', 'تذكّر أن حسن الصوت نعمة من الله يُسأل العبد عن شكرها واستعمالها في طاعته.'] }
                        ]
                    },
                    {
                        id: 'heart_04', title: 'الخشوع وحضور القلب في المحراب', readTime: 3,
                        summary: 'خشوع المصلين فرع عن خشوع إمامهم وتدبره للآيات التي يتلوها.',
                        sections: [
                            { heading: 'مفاتيح الخشوع أثناء التلاوة', points: ['القراءة المسبقة للتفسير الميسر وغريب الكلمات قبل الصلاة ولو في عشر دقائق.', 'التفاعل القلبي الطبيعي مع آيات الوعد والوعيد دون تكلف أو تصنع بكاء.', 'التأني في القراءة والركوع والسجود؛ فالطمأنينة روح الصلاة.'] }
                        ]
                    },
                    {
                        id: 'heart_05', title: 'وقفة محاسبة سريعة (دقيقة قبل وبعد الصلاة)', readTime: 2,
                        summary: 'دقيقة صامتة تحفظ بها قلبك قبل الدخول في الصلاة وتختم بها ليلتك بالاستغفار.',
                        sections: [
                            { heading: 'برنامج الدقيقة', points: ['قبل الصلاة: استغفار، تجديد نية، وسؤال الله الفتح والتيسير.', 'بعد الصلاة: حمد الله على التمام، والاستغفار من التقصير، ومغادرة المحراب بتواضع وانكسار.'] }
                        ]
                    }
                ],
                resources: [
                    { title: 'أعمال القلوب', author: 'الشيخ د. خالد بن عثمان السبت', type: 'سلسلة علمية وكتاب', policy: 'official', note: 'تأصيل علمي وتربوي متكامل للإخلاص والخشوع والمراقبة واليقين.' },
                    { title: 'التبيان في آداب حملة القرآن', author: 'الإمام النووي رحمه الله', type: 'كتاب تراثي معتمد', policy: 'open', note: 'أجمع كتاب مختصر في آداب قارئ القرآن وإمامته وإخلاصه.' }
                ]
            },
            {
                id: 'fiqh',
                title: 'فقه الإمامة وأحكام التراويح',
                cards: [
                    {
                        id: 'fiqh_01', title: 'أحكام صلاة التراويح والتهجد', readTime: 3,
                        summary: 'ضوابط شرعية ميسرة تضبط عدد الركعات وصفتها ووقتها وفق السنة النبوية.',
                        sections: [
                            { heading: 'أهم الأحكام العملية', points: ['صلاة الليل مثنى مثنى (ركعتان ثم تسليم)، والأمر في عدد الركعات واسع والأفضل مراعاة حال المصلين.', 'السنة إتمام الصلاة مع الإمام حتى ينصرف ليكتب للمصلين قيام ليلة.', 'التوازن بين الطمأنينة وعدم الإطالة الشاقة على الضعفاء وكبار السن.'] }
                        ]
                    },
                    {
                        id: 'fiqh_02', title: 'أحكام الوتر والقنوت', readTime: 3,
                        summary: 'هدايات نبوية في صلاة الوتر وآداب القنوت والبعد عن السجع المتكلف.',
                        sections: [
                            { heading: 'ضوابط الوتر والقنوت', points: ['يُسن في الوتر القراءة بـ «الأعلى» و«الكافرون» و«الإخلاص».', 'في القنوت: الالتزام بجوامع الدعاء المأثور، وعدم الإطالة المملة، وتجنب التلحين المتكلف والصراخ.', 'من كان سيصلي التهجد في العشر الأواخر يُؤخر الوتر لآخر صلاته، وإن أوتر مع التراويح فلا يعيد وتراً آخر.'] }
                        ]
                    },
                    {
                        id: 'fiqh_03', title: 'دليل سجود السهو السريع للإمام', readTime: 3,
                        summary: 'ملخص عملي واضح لأحوال سجود السهو (الزيادة، النقص، الشك) ليتصرف الإمام بثبات وطمأنينة.',
                        table: {
                            headers: ['سبب السهو', 'الحكم', 'موضع السجود'],
                            rows: [
                                ['نقص واجب (كالتشهد الأول)', 'يمضي في صلاته ولا يرجع إذا استتم قائماً', 'سجدتان قبل السلام'],
                                ['زيادة فعل (كركوع أو سجود زائد)', 'يتوقف فور التذكر ويكمل صلاته', 'سجدتان بعد السلام'],
                                ['الشك مع غلبة الظن', 'يبني على ما غلب على ظنه', 'سجدتان بعد السلام'],
                                ['الشك دون ترجيح', 'يبني على اليقين (الأقل)', 'سجدتان قبل السلام']
                            ]
                        }
                    },
                    {
                        id: 'fiqh_04', title: 'ضوابط القراءة من المصحف في النافلة', readTime: 2,
                        summary: 'يجوز للإمام القراءة من المصحف في صلاة التراويح والتهجد عند الحاجة مع مراعاة الخشوع.',
                        sections: [
                            { heading: 'آداب الحمل والقراءة', points: ['يفضل وضع المصحف على حامل مناسب أمام الإمام لتقليل الحركة أثناء الصلاة.', 'الحفظ المتقن مع المراجعة أولى وأجمع للقلب، والمصحف وسيلة استيثاق لا تُخل بالخشوع.'] }
                        ]
                    },
                    {
                        id: 'fiqh_05', title: 'فقه الفتح على الإمام وأخطاء القراءة', readTime: 3,
                        summary: 'كيف يتعامل الإمام بهدوء وثقة عند التوقف أو التباس الآيات في المحراب؟',
                        sections: [
                            { heading: 'إدارة الموقف بهدوء', points: ['لا تتوتر عند التوقف؛ أعد الآية بهدوء مرة واحدة، فإن لم تستحضرها استمع للفتح من خلفك.', 'اللحن الجلي في الفاتحة يوجب التصحيح فوراً، أما في غيرها فالأمر فيه سعة مع الحرص على التصويب.', 'اتفق مع حافظ متقن يقف خلفك مباشرة ليكون هو المرجع الهادئ في الفتح.'] }
                        ]
                    },
                    {
                        id: 'fiqh_06', title: 'آداب المحراب ومراعاة المصلين', readTime: 2,
                        summary: 'الإمام قدوة في سمته ورفقه وهدوئه، ومراعاة أحوال المصلين من فقه الإمامة.',
                        sections: [
                            { heading: 'من هدي النبي ﷺ في الإمامة', points: ['الرفق بالناس وتخفيف الصلاة عند سماع بكاء الصبي أو وجود كبار السن.', 'تسوية الصفوف والتذكير اللطيف بسكينة المسجد وإغلاق الهواتف قبل التكبير.', 'ترك مهلة يسيرة للاستراحة والذكر بين كل أربع ركعات.'] }
                        ]
                    }
                ],
                resources: [
                    { title: 'الملخص الفقهي (باب صلاة التطوع والإمامة)', author: 'الشيخ د. صالح الفوزان', type: 'كتاب فقهي ميسر', policy: 'reference', note: 'عرض واضح ومختصر لأحكام صلاة الجماعة والتراويح وسجود السهو.' },
                    { title: 'رسالة في سجود السهو', author: 'الشيخ محمد بن صالح العثيمين رحمه الله', type: 'رسالة علمية مختصرة', policy: 'open', note: 'من أيسر وأدق الرسائل التطبيقية في ضبط أحكام سجود السهو للإمام والمأموم.' }
                ]
            }
        ];

        function findAcademyCardById(cardId) {
            if (!cardId) return null;
            for (const track of ACADEMY_DATA) {
                const found = track.cards.find(c => c.id === cardId);
                if (found) return { ...found, trackTitle: track.title };
            }
            return null;
        }

        // بيانات الليالي الكاملة (الأجزاء 1 إلى 5 محدثة بالكامل من المصادر الموثقة + الأجزاء 6 إلى 10)
        // بيانات الليالي وأخلاق الإمام وأوراد رمضان في js/ramadan-data.js (تُحمَّل مع وحدة رمضان)
        const NIGHTS_DATA = {};
