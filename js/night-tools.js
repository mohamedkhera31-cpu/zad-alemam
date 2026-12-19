/* أدوات بطاقة الليلة: المشاركة، الطباعة (PDF من المتصفح)، ووضع المحراب. تُحمَّل مع وحدة رمضان.
   لا يُرسل شيء تلقائياً، ولا تُشارك الملاحظات الشخصية ولا تنبيهات دفتر التثبيت. */
(function () {
    'use strict';

    const PART_TITLES = { khutbah: 'الخاطرة', quiz: 'أسئلة المسابقة', ethic: 'خُلُق الليلة', tafsir: 'ملخص التفسير', reflections: 'مواطن التدبر' };

    function nightLink(n, part) {
        return location.origin + location.pathname + '#ramadan/night/' + n + (part ? '/' + part : '');
    }

    // النصوص كما هي في البطاقة دون تعديل
    function shareText(n, part, withAnswers) {
        const d = NIGHTS_DATA[n];
        if (!d) return '';
        const out = [];
        if (part === 'khutbah' && d.khutbah) {
            const points = state.khutbahMode === 'short' ? d.khutbah.shortPoints : d.khutbah.fullPoints;
            out.push('خاطرة الليلة ' + n + ': ' + d.khutbah.title, d.khutbah.ayah, (points || []).map((p) => '• ' + p).join('\n'));
            if (d.khutbah.dua) out.push('الخاتمة: ' + d.khutbah.dua);
        } else if (part === 'quiz' && d.quiz) {
            out.push('✦ مسابقة ' + d.title + ' ✦');
            out.push(d.quiz.map((q, i) => (i + 1) + ') [' + q.level + '] ' + q.q + (withAnswers ? '\nالإجابة: ' + q.a + (q.ref ? ' (' + q.ref + ')' : '') : '')).join('\n\n'));
        } else if (part === 'ethic' && IMAM_ETHICS_30[n]) {
            const e = IMAM_ETHICS_30[n];
            out.push('خُلُق الليلة ' + n + ': ' + e.title, e.quote, e.meaning, 'في المحراب: ' + e.practiceMihrab, 'مع الناس: ' + e.practiceLife, 'المصدر: ' + e.source);
        } else if (part === 'tafsir') {
            out.push('ملخص التفسير — ' + d.title);
            out.push((d.tafsirSections || []).map((s) => s.range + ' — ' + s.topic + '\n' + s.summary).join('\n\n') || (d.tafsirPoints || []).join('\n'));
        } else if (part === 'reflections' && d.reflections) {
            out.push('مواطن التدبر — ' + d.title, d.reflections.map((r) => '✦ ' + r).join('\n'));
        } else return '';
        out.push('— من منصة زاد الإمام', nightLink(n, part));
        return out.filter(Boolean).join('\n\n');
    }

    function openShareDialog(n, part) {
        const text = shareText(n, part, false);
        if (!text) { showToast('لا يوجد محتوى للمشاركة', 'warn'); return; }
        const b = 'min-h-[44px] px-4 rounded-xl font-bold border border-slate-200 dark:border-night-border';
        openInfoDialog('مشاركة ' + PART_TITLES[part], `<div class="space-y-3" data-share-n="${n}" data-share-part="${part}">
            ${part === 'quiz' ? '<label class="flex items-center gap-3 min-h-[44px] cursor-pointer font-bold text-sm"><input type="checkbox" id="share-answers" onchange="refreshShareText()"> تضمين الإجابات</label>' : ''}
            <textarea id="share-text" readonly rows="8" aria-label="نص المشاركة" class="w-full p-3 rounded-xl border border-slate-200 dark:border-night-border bg-slate-50 dark:bg-night-soft text-sm leading-relaxed">${esc(text)}</textarea>
            <div class="flex flex-wrap gap-2">
                <button type="button" onclick="shareAction('copy')" class="min-h-[44px] px-4 rounded-xl font-bold bg-brand-600 text-white">نسخ النص</button>
                ${navigator.share ? `<button type="button" onclick="shareAction('native')" class="${b}">مشاركة…</button>` : ''}
                <button type="button" onclick="shareAction('whatsapp')" class="${b}">واتساب</button>
                <button type="button" onclick="shareAction('link')" class="${b}">نسخ رابط المحتوى</button>
            </div></div>`);
    }
    function refreshShareText() {
        const box = document.querySelector('[data-share-part]');
        if (!box) return;
        const inc = document.getElementById('share-answers');
        document.getElementById('share-text').value = shareText(Number(box.dataset.shareN), box.dataset.sharePart, !!(inc && inc.checked));
    }
    function shareAction(kind) {
        const box = document.querySelector('[data-share-part]');
        if (!box) return;
        const n = Number(box.dataset.shareN), part = box.dataset.sharePart;
        const text = document.getElementById('share-text').value;
        if (kind === 'copy') copyTextSafe(text, 'تم نسخ النص');
        else if (kind === 'link') copyTextSafe(nightLink(n, part), 'تم نسخ الرابط');
        else if (kind === 'whatsapp') window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
        else if (kind === 'native' && navigator.share) navigator.share({ text }).catch(() => {});
    }

    /* ---------- الطباعة ---------- */
    // البداية والنهاية من نص «السور» للبطاقة: «الفاتحة (1 - 7)، البقرة (1 - 141)»
    function readingBounds(surahs) {
        const parts = [...String(surahs || '').matchAll(/([^،()]+?)\s*\((\d+)\s*-\s*(\d+)\)/g)];
        if (!parts.length) return null;
        const clean = (s) => s.replace(/^\s*إلى\s+/, '').trim();
        const a = parts[0], b = parts[parts.length - 1];
        return { from: clean(a[1]) + '، الآية ' + a[2], to: clean(b[1]) + '، الآية ' + b[3] };
    }

    const PRINT_OPTIONS = [
        ['reading', 'مقدار القراءة', true], ['tafsir', 'ملخص التفسير', true], ['rare', 'غريب الكلمات', true],
        ['alerts', 'تنبيهات التثبيت (خاصة بك)', false], ['khutbah', 'الخاطرة', true], ['ethic', 'خُلُق الليلة', true],
        ['quiz', 'المسابقة', true], ['answers', 'الإجابات', false], ['notes', 'ملاحظاتي الشخصية (خاصة)', false]
    ];
    function openPrintNight(n) {
        openInfoDialog('طباعة بطاقة الليلة ' + n, `<div class="space-y-2">
            <p class="text-sm">اختر المحتويات، ثم اطبع البطاقة أو حمّلها ملف PDF.</p>
            ${PRINT_OPTIONS.map(([k, l, on]) => `<label class="flex items-center gap-3 min-h-[44px] cursor-pointer font-bold text-sm"><input type="checkbox" data-print="${k}" ${on ? 'checked' : ''}> ${l}</label>`).join('')}
            <div class="flex flex-wrap gap-2">
                <button type="button" onclick="doPrintNight(${n})" class="flex-1 min-h-[48px] px-4 rounded-xl bg-brand-600 text-white font-bold">طباعة</button>
                <button type="button" onclick="downloadNightPdf(${n})" class="flex-1 min-h-[48px] px-4 rounded-xl border-2 border-brand-300 dark:border-night-border font-bold">تحميل PDF</button>
            </div></div>`);
    }

    function buildPrintHtml(n, pick) {
        const d = NIGHTS_DATA[n] || {};
        const sec = (title, body) => body ? `<section><h3>${title}</h3>${body}</section>` : '';
        const li = (items) => items.length ? '<ul>' + items.map((x) => `<li>${x}</li>`).join('') + '</ul>' : '';
        let html = `<header><p>زاد الإمام</p><h1>${d.title || 'الليلة ' + n + ' — الجزء ' + n}</h1></header>`;
        if (pick.reading) {
            const b = readingBounds(d.surahs);
            html += sec('مقدار القراءة', `<p>${d.surahs || 'الجزء ' + n}</p>${b ? `<p>البداية: ${b.from} — النهاية: ${b.to}</p>` : ''}`);
        }
        if (pick.tafsir) {
            html += sec('ملخص التفسير', (d.tafsirSections || []).map((s) => `<div class="print-block"><h4>${s.range} — ${s.topic}</h4><p>${s.summary}</p></div>`).join('') || li(d.tafsirPoints || []));
        }
        if (pick.rare) html += sec('غريب الألفاظ', li((d.rareWords || []).map((w) => `<strong>${w.word}:</strong> ${w.meaning}`)));
        if (pick.alerts) html += sec('تنبيهات التثبيت', li(state.retentionItems.filter((i) => Number(i.juz) === n).map((a) => `<strong>${esc(a.surah)}:</strong> ${esc(a.hint)}`)));
        if (pick.khutbah && d.khutbah) {
            const points = state.khutbahMode === 'short' ? d.khutbah.shortPoints : d.khutbah.fullPoints;
            html += sec('الخاطرة: ' + d.khutbah.title, `<p class="print-ayah">${d.khutbah.ayah}</p>${li(points || [])}<p>الخاتمة: ${d.khutbah.dua}</p>`);
        }
        const eth = IMAM_ETHICS_30[n];
        if (pick.ethic && eth) html += sec('خُلُق الليلة: ' + eth.title, `<p class="print-ayah">${eth.quote}</p><p>${eth.meaning}</p><p>في المحراب: ${eth.practiceMihrab}</p><p>مع الناس: ${eth.practiceLife}</p><p>المصدر: ${eth.source}</p>`);
        if (pick.quiz && d.quiz) {
            html += sec('مسابقة الليلة', d.quiz.map((q, i) => `<div class="print-block"><p><strong>س${i + 1} (${q.level}):</strong> ${q.q}</p>${pick.answers ? `<p>الإجابة: ${q.a}${q.ref ? ' — ' + q.ref : ''}</p>` : ''}</div>`).join(''));
        }
        if (pick.notes) {
            const notes = [state.customNightNotes[n], state.customKhutbahs[n]].filter(Boolean);
            html += sec('ملاحظاتي', notes.map((t) => `<p class="print-note">${esc(t)}</p>`).join(''));
        }
        // المصادر المتوفرة في البطاقة وملفات المحتوى
        const src = [];
        if (typeof EMBEDDED_BATCH_1_5 !== 'undefined' && EMBEDDED_BATCH_1_5.sources) {
            if (pick.rare) src.push('غريب الألفاظ: ' + EMBEDDED_BATCH_1_5.sources.rareWords);
        }
        if (pick.ethic && eth) src.push('خُلُق الليلة: ' + eth.source);
        if (src.length) html += sec('المصادر', li(src));
        return `<div class="print-doc" dir="rtl">${html}</div>`;
    }

    function readPrintChoices() {
        const pick = {};
        document.querySelectorAll('[data-print]').forEach((c) => { pick[c.dataset.print] = c.checked; });
        closeInfoDialog();
        return pick;
    }

    /* ملف PDF يُصنع على الجهاز نفسه دون مكتبات ولا خدمات خارجية: نرسم صفحات A4 على canvas
       (فيتولى المتصفح تشكيل الحروف العربية والحركات) ثم نضع كل صفحة صورةً في ملف PDF. */
    const PAGE = { w: 1654, h: 2339, m: 116 }; // A4 بدقة 200
    const PDF_STYLE = {
        brand: { size: 30, weight: 700, gap: 0 }, h1: { size: 48, weight: 800, gap: 30, rule: true },
        h3: { size: 39, weight: 800, gap: 34, rule: true }, h4: { size: 34, weight: 800, gap: 14 },
        p: { size: 33, weight: 400, gap: 8 }, li: { size: 33, weight: 400, gap: 6, indent: 46 },
        ayah: { size: 44, weight: 400, gap: 10, font: 'Amiri', lh: 2.2 }
    };
    async function renderPdfPages(html, footer) {
        const sample = 'بِسْمِ اللَّهِ';
        if (document.fonts) await Promise.all(['400 33px Cairo', '800 33px Cairo', '400 44px Amiri'].map((f) => document.fonts.load(f, sample).catch(() => {})));
        const box = document.createElement('div');
        box.innerHTML = html;
        const pages = [];
        let ctx, y;
        const font = (s) => s.weight + ' ' + s.size + 'px ' + (s.font || 'Cairo') + ', "Segoe UI", Tahoma, sans-serif';
        const newPage = () => {
            const c = document.createElement('canvas');
            c.width = PAGE.w; c.height = PAGE.h;
            ctx = c.getContext('2d');
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, PAGE.w, PAGE.h);
            ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
            pages.push(c);
            y = PAGE.m;
        };
        const wrap = (text, width) => {
            const lines = [];
            let line = '';
            text.split(/\s+/).filter(Boolean).forEach((word) => {
                const next = line ? line + ' ' + word : word;
                if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
            });
            if (line) lines.push(line);
            return lines;
        };
        newPage();
        box.querySelectorAll('h1, h3, h4, p, li').forEach((el) => {
            const tag = el.tagName.toLowerCase();
            const style = el.classList.contains('print-ayah') ? PDF_STYLE.ayah : (tag === 'p' && el.parentElement.tagName === 'HEADER') ? PDF_STYLE.brand : PDF_STYLE[tag];
            const lh = Math.round(style.size * (style.lh || 1.85));
            const indent = style.indent || 0;
            ctx.font = font(style);
            const lines = [].concat(...el.textContent.split('\n').map((part) => wrap(part, PAGE.w - 2 * PAGE.m - indent)));
            if (!lines.length) return;
            const bottom = PAGE.h - PAGE.m - 60;
            // العنوان لا يبقى وحيداً أسفل الصفحة
            const keep = /^h/.test(tag) ? lines.length * lh + 3 * 62 : lh;
            if (y > PAGE.m && y + style.gap + keep > bottom) newPage();
            else if (y > PAGE.m) y += style.gap;
            lines.forEach((line, i) => {
                if (y + lh > bottom) newPage();
                ctx.font = font(style); ctx.fillStyle = '#000';
                if (tag === 'li' && i === 0) ctx.fillText('•', PAGE.w - PAGE.m, y + lh / 2);
                ctx.fillText(line, PAGE.w - PAGE.m - indent, y + lh / 2);
                y += lh;
            });
            if (style.rule) { ctx.fillStyle = '#999'; ctx.fillRect(PAGE.m, y + 2, PAGE.w - 2 * PAGE.m, 2); y += 10; }
        });
        pages.forEach((c, i) => {
            const g = c.getContext('2d');
            g.font = font({ size: 26, weight: 400 }); g.fillStyle = '#555'; g.textAlign = 'center';
            g.fillText(footer + ' — صفحة ' + (i + 1) + ' من ' + pages.length, PAGE.w / 2, PAGE.h - PAGE.m + 30);
        });
        return pages;
    }

    function pdfFromCanvases(canvases) {
        const enc = new TextEncoder();
        const parts = [], offsets = [];
        let size = 0;
        const push = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length; };
        const obj = (id, dict, stream) => {
            offsets[id] = size;
            push(id + ' 0 obj\n' + dict + '\n');
            if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
            push('endobj\n');
        };
        push('%PDF-1.4\n');
        const ids = canvases.map((c, i) => 3 + i * 3);
        obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
        obj(2, '<< /Type /Pages /Count ' + canvases.length + ' /Kids [' + ids.map((id) => id + ' 0 R').join(' ') + '] >>');
        canvases.forEach((c, i) => {
            const id = ids[i];
            const bin = atob(c.toDataURL('image/jpeg', 0.9).split(',')[1]);
            const jpg = new Uint8Array(bin.length);
            for (let k = 0; k < bin.length; k++) jpg[k] = bin.charCodeAt(k);
            const draw = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
            obj(id, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ' + (id + 1) + ' 0 R >> >> /Contents ' + (id + 2) + ' 0 R >>');
            obj(id + 1, '<< /Type /XObject /Subtype /Image /Width ' + c.width + ' /Height ' + c.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>', jpg);
            obj(id + 2, '<< /Length ' + draw.length + ' >>', draw);
        });
        const xref = size, total = offsets.length;
        push('xref\n0 ' + total + '\n0000000000 65535 f \n');
        for (let id = 1; id < total; id++) push(String(offsets[id]).padStart(10, '0') + ' 00000 n \n');
        push('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
        return new Blob(parts, { type: 'application/pdf' });
    }

    async function downloadNightPdf(n) {
        const pick = readPrintChoices();
        showToast('جارٍ تجهيز الملف…');
        try {
            const blob = pdfFromCanvases(await renderPdfPages(buildPrintHtml(n, pick), 'زاد الإمام — الليلة ' + n));
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'zad-al-imam-night-' + n + '.pdf';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        } catch (e) {
            console.error(e);
            showToast('تعذّر إنشاء الملف على هذا الجهاز. استعمل «طباعة» ثم «حفظ بصيغة PDF».', 'warn');
        }
    }

    function doPrintNight(n) {
        const pick = readPrintChoices();
        const area = document.getElementById('print-area');
        area.innerHTML = buildPrintHtml(n, pick);
        document.body.classList.add('zad-printing');
        const done = () => { document.body.classList.remove('zad-printing'); area.innerHTML = ''; window.removeEventListener('afterprint', done); };
        window.addEventListener('afterprint', done);
        window.print();
    }

    /* ---------- وضع المحراب (تطوير وضع الإلقاء السريع) ---------- */
    let mihrabNight = 0;
    function renderMihrab() {
        const n = mihrabNight;
        const d = NIGHTS_DATA[n] || {};
        const b = readingBounds(d.surahs);
        const alerts = state.retentionItems.filter((i) => Number(i.juz) === n);
        const k = d.khutbah;
        const points = k ? (state.khutbahMode === 'short' ? k.shortPoints : k.fullPoints) || [] : [];
        const notes = [state.customKhutbahs[n], state.customNightNotes[n]].filter(Boolean);
        document.getElementById('delivery-content').innerHTML = `
            <div class="mihrab-block">
                <h2>الليلة ${n}</h2>
                <p><strong>مقدار القراءة:</strong> ${d.surahs || 'الجزء ' + n}</p>
                ${b ? `<p><strong>البداية:</strong> ${b.from}</p><p><strong>النهاية:</strong> ${b.to}</p>` : ''}
            </div>
            <div class="mihrab-block"><h3>تنبيهات الحفظ</h3>
                ${alerts.length ? '<ul>' + alerts.map((a) => `<li><strong>${esc(a.surah)}:</strong> ${esc(a.hint)}</li>`).join('') + '</ul>' : '<p>لا مواضع متفلتة مسجلة لهذا الجزء.</p>'}
            </div>
            ${k ? `<div class="mihrab-block"><h3>${k.title}</h3><p class="font-quran mihrab-ayah">${k.ayah}</p><ol>${points.map((p) => `<li>${p}</li>`).join('')}</ol><p><strong>الخاتمة:</strong> ${k.dua}</p></div>` : ''}
            ${notes.length ? `<div class="mihrab-block"><h3>ملاحظاتي</h3>${notes.map((t) => `<p>${esc(t)}</p>`).join('')}</div>` : ''}`;
    }
    function applyMihrabLook() {
        const box = document.getElementById('mihrab-box');
        box.style.setProperty('--mihrab-scale', String(state.mihrabScale || 1));
        box.classList.toggle('mihrab-light', !!state.mihrabLight);
        const t = document.getElementById('mihrab-theme');
        if (t) t.setAttribute('aria-pressed', String(!state.mihrabLight));
    }
    function updateMihrabAudio() {
        const btn = document.getElementById('mihrab-audio');
        if (!btn) return;
        const A = window.ZadAudio;
        const has = !!(A && A.state.session);
        btn.hidden = !has;
        if (has) btn.textContent = A.isActive() ? 'إيقاف التلاوة مؤقتاً' : 'متابعة التلاوة';
    }
    let audioHooked = false;
    function openDeliveryModal(n) {
        mihrabNight = n;
        renderMihrab();
        const m = document.getElementById('delivery-modal');
        applyMihrabLook();
        const fs = document.getElementById('mihrab-fullscreen');
        if (fs) fs.hidden = !m.requestFullscreen;
        if (window.ZadAudio && !audioHooked) { audioHooked = true; window.ZadAudio.subscribe(updateMihrabAudio); }
        updateMihrabAudio();
        m.classList.remove('hidden');
        m.classList.add('flex');
        m.scrollTop = 0;
    }
    function closeDeliveryModal() {
        const m = document.getElementById('delivery-modal');
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        m.classList.add('hidden');
        m.classList.remove('flex');
    }
    function mihrabFont(dir) {
        state.mihrabScale = Math.min(1.8, Math.max(0.85, Math.round(((state.mihrabScale || 1) + dir * 0.15) * 100) / 100));
        saveState(); applyMihrabLook();
    }
    function mihrabTheme() { state.mihrabLight = !state.mihrabLight; saveState(); applyMihrabLook(); }
    function mihrabFullscreen() {
        const m = document.getElementById('delivery-modal');
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if (m.requestFullscreen) m.requestFullscreen().catch(() => showToast('تعذّر ملء الشاشة على هذا الجهاز', 'warn'));
    }
    function mihrabAudio() { if (window.ZadAudio) window.ZadAudio.toggle(); }

    Object.assign(window, {
        openShareDialog, refreshShareText, shareAction, openPrintNight, doPrintNight, downloadNightPdf,
        openDeliveryModal, closeDeliveryModal, mihrabFont, mihrabTheme, mihrabFullscreen, mihrabAudio,
        zadNightTools: { shareText, readingBounds, buildPrintHtml }
    });
})();
