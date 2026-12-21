(function() {
    'use strict';

    const STORAGE_PREFIX = 'kidsHub.mistakeBank.';
    const HISTORY_PREFIX = 'kidsHub.mistakeHistory.';
    const PAGE_PREFIX = 'kidsHub.p.';
    const INTERVALS = [1, 3, 7];
    const MAX_ITEMS = 60;
    const MAX_HISTORY = 1500;
    const KIDS = ['ethan', 'alexia'];
    const SUBJECTS = ['maths', 'english'];

    function stripHtml(s) {
        if (typeof s !== 'string') return '';
        return s.replace(/<[^>]*>?/gm, '');
    }

    function hashQuestion(topic, prompt, answer) {
        const str = (topic || '') + '|' + stripHtml(prompt || '') + '|' + stripHtml(answer || '');
        let hash = 0x811c9dc5;
        for (let i = 0; i < str.length; i++) {
            hash ^= str.charCodeAt(i);
            hash = Math.imul(hash, 0x01000193);
        }
        return (hash >>> 0).toString(16);
    }

    function sydneyToday(overrideDate) {
        if (overrideDate && /^\d{4}-\d{2}-\d{2}$/.test(overrideDate)) {
            return overrideDate;
        }
        try {
            return new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Australia/Sydney',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }).format(new Date());
        } catch (e) {
            const d = new Date();
            return d.toISOString().split('T')[0];
        }
    }

    function addDays(ymd, days) {
        const parts = ymd.split('-');
        const date = new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)));
        date.setUTCDate(date.getUTCDate() + days);
        return date.toISOString().split('T')[0];
    }

    function valid(child, subject) {
        return KIDS.includes(child) && SUBJECTS.includes(subject);
    }

    function load(child, subject) {
        if (!valid(child, subject)) return [];
        try {
            const data = localStorage.getItem(STORAGE_PREFIX + child + '.' + subject);
            const arr = data ? JSON.parse(data) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    function save(child, subject, items) {
        if (!valid(child, subject)) return false;
        try {
            localStorage.setItem(STORAGE_PREFIX + child + '.' + subject, JSON.stringify(items));
            return true;
        } catch (e) {
            return false;
        }
    }

    function nextIntervalDays(streak) {
        return INTERVALS[Math.min(streak, 2)] || 7;
    }

    /* ---------- full mistake history (Parent Review) ----------
       The active bank above keeps its original behaviour (items leave it once answered
       correctly twice in review). The history keeps EVERY mistake ever recorded, including
       mastered ones, plus the child's answer, dates missed and parent review state. */

    function isDay(d) { return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d); }

    function loadHistory(child, subject) {
        if (!valid(child, subject)) return [];
        try {
            const data = localStorage.getItem(HISTORY_PREFIX + child + '.' + subject);
            const arr = data ? JSON.parse(data) : [];
            return Array.isArray(arr) ? arr.filter(h => h && typeof h === 'object' && h.qHash) : [];
        } catch (e) {
            return [];
        }
    }

    function saveHistory(child, subject, items) {
        if (!valid(child, subject)) return false;
        try {
            if (items.length > MAX_HISTORY) {
                items = items.slice().sort((a, b) => String(a.lastMissed || '').localeCompare(String(b.lastMissed || ''))).slice(-MAX_HISTORY);
            }
            localStorage.setItem(HISTORY_PREFIX + child + '.' + subject, JSON.stringify(items));
            return true;
        } catch (e) {
            return false;
        }
    }

    function snapshot(q) {
        const data = {
            prompt: q.prompt,
            kind: q.kind,
            choices: q.choices,
            answer: q.answer,
            cls: q.cls,
            layout: q.layout,
            layoutPre: q.layoutPre,
            fields: q.fields,
            dot: q.dot,
            hint: q.hint,
            hint2: q.hint2,
            explain: q.explain,
            sub: q.sub,
            textMeta: q.textMeta,
            planStep: q.planStep,
            keys: q.keys
        };
        if (q.vis && JSON.stringify(q.vis).length < 30000) {
            data.vis = q.vis;
        }
        return data;
    }

    function cleanAnswer(a) {
        if (a == null) return null;
        const s = String(a).trim();
        if (!s) return null;
        const plain = stripHtml(s).replace(/&nbsp;/g, ' ').trim();
        if (!plain || plain === '–' || plain === '-') return null;
        return s.slice(0, 2000);
    }

    function addDate(rec, d) {
        if (!isDay(d)) return;
        rec.missedDates = Array.isArray(rec.missedDates) ? rec.missedDates : [];
        if (!rec.missedDates.includes(d)) rec.missedDates.push(d);
        rec.missedDates.sort();
        if (!isDay(rec.firstMissed) || d < rec.firstMissed) rec.firstMissed = d;
        if (!isDay(rec.lastMissed) || d > rec.lastMissed) rec.lastMissed = d;
    }

    function newRecord(child, subject, qHash, topic, data, day, source) {
        return {
            id: 'h_' + qHash + '_' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
            qHash: qHash,
            kid: child,
            subject: subject,
            topic: topic || '',
            prompt: data && data.prompt,
            answer: data && data.answer,
            data: data || {},
            firstMissed: isDay(day) ? day : sydneyToday(),
            lastMissed: isDay(day) ? day : sydneyToday(),
            missedDates: isDay(day) ? [day] : [],
            missedCount: 0,
            childAnswer: null,
            childAnswers: [],
            status: 'active',
            lastReviewed: null,
            reviewCount: 0,
            source: source || 'bank'
        };
    }

    function noteChildAnswer(rec, day, a) {
        a = cleanAnswer(a);
        if (!a) return;
        rec.childAnswers = Array.isArray(rec.childAnswers) ? rec.childAnswers : [];
        rec.childAnswers.push({ d: day, a: a });
        if (rec.childAnswers.length > 10) rec.childAnswers = rec.childAnswers.slice(-10);
        rec.childAnswer = a;
    }

    /* a real new miss during a lesson */
    function historyMiss(child, subject, qHash, topic, data, today, childAnswer) {
        try {
            const history = loadHistory(child, subject);
            let rec = history.find(h => h.qHash === qHash);
            if (!rec) {
                rec = newRecord(child, subject, qHash, topic, data, today, 'bank');
                history.push(rec);
            }
            addDate(rec, today);
            rec.missedCount = (rec.missedCount || 0) + 1;
            rec.status = 'active';
            rec.data = data;
            rec.prompt = data.prompt;
            rec.answer = data.answer;
            if (topic) rec.topic = topic;
            noteChildAnswer(rec, today, childAnswer);
            saveHistory(child, subject, history);
        } catch (e) {}
    }

    function historyReview(child, subject, item, idOrHash, ok, today) {
        try {
            const history = loadHistory(child, subject);
            const hash = item ? item.qHash : null;
            let rec = history.find(h => (hash && h.qHash === hash) || h.id === idOrHash || h.qHash === idOrHash || (item && h.bankId === item.id));
            if (!rec && item) {
                rec = newRecord(child, subject, item.qHash, item.topic, item.data || {}, item.addedDay, 'bank');
                rec.missedCount = 1;
                rec.bankId = item.id;
                history.push(rec);
            }
            if (!rec) return;
            if (ok) {
                if (item && (item.streak || 0) >= 2) { rec.status = 'mastered'; rec.masteredDay = today; }
                else if (!item && rec.status !== 'mastered') { /* item already gone from bank: leave status */ }
            } else {
                rec.status = 'active';
                addDate(rec, today);
                rec.missedCount = (rec.missedCount || 0) + 1;
            }
            saveHistory(child, subject, history);
        } catch (e) {}
    }

    /* Import older data once per record, without ever counting it as a new miss:
       (a) items still in the active bank, (b) the lesson pages' own 14-day "review mistakes
       together" log (S.rev) inside kidsHub.p.<kid>.daily / kidsHub.p.<kid>.english. */
    function syncLegacy(child) {
        if (!KIDS.includes(child)) return;
        SUBJECTS.forEach(subject => {
            try {
                const history = loadHistory(child, subject);
                let changed = false;
                const bank = load(child, subject);
                const bankHashes = new Set(bank.map(b => b && b.qHash));
                bank.forEach(b => {
                    if (!b || !b.qHash) return;
                    let rec = history.find(h => h.qHash === b.qHash);
                    if (!rec) {
                        rec = newRecord(child, subject, b.qHash, b.topic, b.data || { prompt: b.prompt, answer: b.answer }, b.addedDay, 'bank');
                        rec.missedCount = 1;
                        history.push(rec);
                        changed = true;
                    }
                    if (rec.bankId !== b.id) { rec.bankId = b.id; changed = true; }
                    if (b.childAnswer && !rec.childAnswer) { rec.childAnswer = b.childAnswer; changed = true; }
                });
                const pageKey = PAGE_PREFIX + child + (subject === 'english' ? '.english' : '.daily');
                let rev = null;
                try {
                    const st = JSON.parse(localStorage.getItem(pageKey) || 'null');
                    rev = st && st.rev && typeof st.rev === 'object' ? st.rev : null;
                } catch (e) { rev = null; }
                if (rev) {
                    Object.keys(rev).forEach(date => {
                        if (!Array.isArray(rev[date]) || !isDay(date)) return;
                        rev[date].forEach(e => {
                            if (!e || !e.q || !e.q.prompt) return;
                            const topic = (e.it && e.it.t) || '';
                            const qHash = hashQuestion(topic, e.q.prompt, e.q.answer);
                            const revKey = date + '|' + (e.id || '') + '|' + (e.v != null ? e.v : '');
                            let rec = history.find(h => h.qHash === qHash);
                            if (rec && Array.isArray(rec.revKeys) && rec.revKeys.includes(revKey)) return;
                            if (!rec) {
                                const data = snapshot(e.q);
                                rec = newRecord(child, subject, qHash, topic, data, date, 'rev');
                                if (e.c) rec.correctHTML = String(e.c).slice(0, 2000);
                                history.push(rec);
                            }
                            rec.revKeys = Array.isArray(rec.revKeys) ? rec.revKeys : [];
                            rec.revKeys.push(revKey);
                            addDate(rec, date);
                            rec.missedCount = Math.max(rec.missedCount || 0, rec.missedDates.length, 1);
                            if (!rec.childAnswer && cleanAnswer(e.a)) {
                                rec.childAnswer = cleanAnswer(e.a);
                                rec.childAnswers = Array.isArray(rec.childAnswers) ? rec.childAnswers : [];
                                rec.childAnswers.push({ d: date, a: rec.childAnswer });
                            }
                            if (e.c && !rec.correctHTML) rec.correctHTML = String(e.c).slice(0, 2000);
                            changed = true;
                        });
                    });
                }
                /* history items no longer in the active bank were retired (mastered) or dropped earlier */
                history.forEach(rec => {
                    if (rec.bankId && !bankHashes.has(rec.qHash) && rec.status !== 'mastered' && !rec.parentKept) {
                        rec.status = 'mastered';
                        changed = true;
                    }
                });
                if (changed) saveHistory(child, subject, history);
            } catch (e) {}
        });
    }

    function escText(s) {
        return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function correctAnswerHTML(data, rec) {
        data = data || {};
        try {
            if (data.kind === 'choice' && Array.isArray(data.choices)) {
                const c = data.choices[data.answer];
                if (c != null) return String(c);
            } else if (data.kind === 'text') {
                const t = data.answer && typeof data.answer === 'object' ? data.answer.txt : data.answer;
                if (t != null && t !== '') return '<b>' + escText(t) + '</b>';
            } else if (typeof data.layout === 'string' && data.layout.indexOf('[[') !== -1 && data.answer && typeof data.answer === 'object') {
                return (data.layoutPre || '') + data.layout.replace(/\[\[(\w+)\]\]/g, (m, id) => '<b>' + escText(data.answer[id]) + '</b>');
            } else if (data.answer != null && typeof data.answer !== 'object') {
                return '<b>' + escText(data.answer) + '</b>';
            }
        } catch (e) {}
        if (rec && rec.correctHTML) return rec.correctHTML;
        if (data.answer && typeof data.answer === 'object') {
            return '<b>' + escText(Object.keys(data.answer).map(k => data.answer[k]).join(', ')) + '</b>';
        }
        return '';
    }

    function getAllMistakes(kid) {
        if (!KIDS.includes(kid)) return [];
        syncLegacy(kid);
        const all = [];
        SUBJECTS.forEach(subject => {
            loadHistory(kid, subject).forEach(h => {
                const data = h.data || {};
                all.push({
                    id: h.id,
                    qHash: h.qHash,
                    kid: kid,
                    subject: subject,
                    topic: h.topic || '',
                    prompt: h.prompt != null ? h.prompt : (data.prompt || ''),
                    data: data,
                    childAnswer: h.childAnswer || null,
                    childAnswers: Array.isArray(h.childAnswers) ? h.childAnswers : [],
                    correctAnswerHTML: correctAnswerHTML(data, h),
                    explain: data.explain || '',
                    hint: data.hint || '',
                    hint2: data.hint2 || '',
                    firstMissed: h.firstMissed || '',
                    lastMissed: h.lastMissed || h.firstMissed || '',
                    missedDates: Array.isArray(h.missedDates) ? h.missedDates : [],
                    missedCount: Math.max(h.missedCount || 0, (h.missedDates || []).length, 1),
                    status: h.status === 'mastered' ? 'mastered' : 'active',
                    lastReviewed: h.lastReviewed || null,
                    reviewCount: h.reviewCount || 0,
                    source: h.source || 'bank'
                });
            });
        });
        return all.sort((a, b) => String(b.lastMissed).localeCompare(String(a.lastMissed)) || String(b.firstMissed).localeCompare(String(a.firstMissed)));
    }

    function markReviewed(kid, id, mastered, today) {
        if (!KIDS.includes(kid)) return null;
        today = isDay(today) ? today : sydneyToday();
        let found = null;
        SUBJECTS.forEach(subject => {
            if (found) return;
            const history = loadHistory(kid, subject);
            const rec = history.find(h => h.id === id);
            if (!rec) return;
            rec.lastReviewed = today;
            rec.reviewCount = (rec.reviewCount || 0) + 1;
            rec.status = mastered ? 'mastered' : 'active';
            if (mastered) { rec.masteredDay = today; rec.parentKept = false; }
            else {
                rec.parentKept = true;
                /* bring it back into the lesson's spaced review if it is no longer there */
                try {
                    const bank = load(kid, subject);
                    if (!bank.some(b => b && b.qHash === rec.qHash) && rec.data && rec.data.prompt) {
                        const b = {
                            id: 'mb_' + rec.qHash + '_' + Date.now().toString(36),
                            qHash: rec.qHash,
                            topic: rec.topic || '',
                            prompt: rec.prompt != null ? rec.prompt : rec.data.prompt,
                            answer: rec.data.answer,
                            data: rec.data,
                            addedDay: today,
                            nextDueDay: addDays(today, 1),
                            streak: 0
                        };
                        bank.push(b);
                        rec.bankId = b.id;
                        if (bank.length > MAX_ITEMS) {
                            bank.sort((a, c) => String(a.addedDay).localeCompare(String(c.addedDay)));
                            while (bank.length > MAX_ITEMS) bank.shift();
                        }
                        save(kid, subject, bank);
                    } else {
                        const b = bank.find(x => x && x.qHash === rec.qHash);
                        if (b) { b.streak = 0; b.nextDueDay = addDays(today, 1); save(kid, subject, bank); }
                    }
                } catch (e) {}
            }
            saveHistory(kid, subject, history);
            found = rec;
        });
        return found;
    }

    function exportJson() {
        KIDS.forEach(syncLegacy);
        const out = { app: 'kidsHubMistakeBackup', version: 1, exportedAt: new Date().toISOString(), history: {}, banks: {} };
        KIDS.forEach(k => SUBJECTS.forEach(s => {
            out.history[k + '.' + s] = loadHistory(k, s);
            out.banks[k + '.' + s] = load(k, s);
        }));
        return JSON.stringify(out, null, 1);
    }

    function mergeRecord(local, incoming) {
        /* keep the union of dates and answers; newest review state wins */
        (incoming.missedDates || []).forEach(d => addDate(local, d));
        local.missedCount = Math.max(local.missedCount || 0, incoming.missedCount || 0, (local.missedDates || []).length);
        const seen = new Set((local.childAnswers || []).map(x => x && (x.d + '|' + x.a)));
        (incoming.childAnswers || []).forEach(x => { if (x && !seen.has(x.d + '|' + x.a)) { local.childAnswers = local.childAnswers || []; local.childAnswers.push(x); } });
        if (!local.childAnswer && incoming.childAnswer) local.childAnswer = incoming.childAnswer;
        if (!local.correctHTML && incoming.correctHTML) local.correctHTML = incoming.correctHTML;
        local.revKeys = Array.from(new Set([].concat(local.revKeys || [], incoming.revKeys || [])));
        if (incoming.lastReviewed && (!local.lastReviewed || incoming.lastReviewed >= local.lastReviewed)) {
            local.lastReviewed = incoming.lastReviewed;
            local.status = incoming.status === 'mastered' ? 'mastered' : 'active';
            local.reviewCount = Math.max(local.reviewCount || 0, incoming.reviewCount || 0);
        } else if (!local.lastReviewed && incoming.status === 'mastered') {
            local.status = 'mastered';
        }
        if ((!local.data || !local.data.prompt) && incoming.data) local.data = incoming.data;
    }

    function importJson(str) {
        let inp;
        try { inp = typeof str === 'string' ? JSON.parse(str) : str; } catch (e) { return { ok: false, added: 0, updated: 0, error: 'That file is not a valid backup (not JSON).' }; }
        if (!inp || typeof inp !== 'object' || inp.app !== 'kidsHubMistakeBackup' || (!inp.history && !inp.banks)) {
            return { ok: false, added: 0, updated: 0, error: 'That file is not a Kids Hub mistakes backup.' };
        }
        let added = 0, updated = 0;
        try {
            KIDS.forEach(k => SUBJECTS.forEach(s => {
                const key = k + '.' + s;
                const inc = inp.history && Array.isArray(inp.history[key]) ? inp.history[key] : [];
                if (inc.length) {
                    const local = loadHistory(k, s);
                    inc.forEach(rh => {
                        if (!rh || typeof rh !== 'object' || !rh.qHash) return;
                        const cur = local.find(lh => lh.qHash === rh.qHash);
                        if (!cur) { const c = JSON.parse(JSON.stringify(rh)); c.kid = k; c.subject = s; local.push(c); added++; }
                        else { mergeRecord(cur, rh); updated++; }
                    });
                    saveHistory(k, s, local);
                }
                const incB = inp.banks && Array.isArray(inp.banks[key]) ? inp.banks[key] : [];
                if (incB.length) {
                    const bank = load(k, s);
                    incB.forEach(rb => {
                        if (!rb || typeof rb !== 'object' || !rb.qHash) return;
                        if (!bank.some(lb => lb && lb.qHash === rb.qHash)) { bank.push(rb); if (!inc.length) added++; }
                    });
                    save(k, s, bank);
                }
            }));
            KIDS.forEach(syncLegacy);
            return { ok: true, added: added, updated: updated };
        } catch (e) {
            return { ok: false, added: added, updated: updated, error: String(e && e.message || e) };
        }
    }

    function recordMistake(child, subject, q, it, today, childAnswer) {
        if (!q || q.isExample) return null;
        const items = load(child, subject);
        const qHash = hashQuestion(it.t || '', q.prompt, q.answer);
        
        const data = snapshot(q);

        const existingIdx = items.findIndex(i => i.qHash === qHash);
        let item;

        if (existingIdx !== -1) {
            item = items[existingIdx];
            item.streak = 0;
            item.nextDueDay = addDays(today, 1);
            item.data = data;
            // Move to end to refresh "addedDay" logic for retention if needed, 
            // but requirement says drop oldest by addedDay.
        } else {
            item = {
                id: 'mb_' + qHash + '_' + Date.now().toString(36),
                qHash: qHash,
                topic: it.t || '',
                prompt: q.prompt,
                answer: q.answer,
                data: data,
                addedDay: today,
                nextDueDay: addDays(today, 1),
                streak: 0
            };
            items.push(item);
        }
        if (cleanAnswer(childAnswer)) item.childAnswer = cleanAnswer(childAnswer);

        if (items.length > MAX_ITEMS) {
            items.sort((a, b) => a.addedDay.localeCompare(b.addedDay));
            while (items.length > MAX_ITEMS) items.shift();
        }

        save(child, subject, items);
        historyMiss(child, subject, qHash, it.t || '', data, today, childAnswer);
        return item;
    }

    function recordReviewResult(child, subject, idOrHash, ok, today) {
        const items = load(child, subject);
        const idx = items.findIndex(i => i.id === idOrHash || i.qHash === idOrHash);
        if (idx === -1) return { status: 'missing', item: null };

        const item = items[idx];
        let status = '';

        if (ok) {
            item.streak = (item.streak || 0) + 1;
            if (item.streak === 1) {
                item.nextDueDay = addDays(today, 3);
                status = 'advanced';
            } else {
                items.splice(idx, 1);
                status = 'retired';
            }
        } else {
            item.streak = 0;
            item.nextDueDay = addDays(today, 1);
            status = 'reset';
        }

        save(child, subject, items);
        const snapshotItem = JSON.parse(JSON.stringify(item));
        if (ok && status === 'retired') snapshotItem.streak = 2;
        historyReview(child, subject, ok || !ok ? snapshotItem : null, idOrHash, ok, today);
        return { status: status, item: item };
    }

    function getDue(child, subject, today, maxCount) {
        const items = load(child, subject);
        const limit = maxCount || 5;
        return items
            .filter(i => i.nextDueDay <= today)
            .sort((a, b) => a.nextDueDay.localeCompare(b.nextDueDay) || a.addedDay.localeCompare(b.addedDay))
            .slice(0, limit);
    }

    function toLessonItem(bankItem, qi) {
        return {
            sec: 'fix',
            t: bankItem.topic,
            lvl: 1,
            qi: qi,
            mbId: bankItem.id,
            mbHash: bankItem.qHash,
            mbReview: true,
            mbData: bankItem.data
        };
    }

    function hydrateQuestion(bankData, mbId, mbHash) {
        const q = JSON.parse(JSON.stringify(bankData));
        q._mbReview = true;
        /* older banked spelling questions were saved without their letter keys; rebuild a letter keypad from the answer */
        if (!q.keys && q.kind !== 'choice' && q.kind !== 'text' && q.answer && typeof q.answer.a === 'string' && /^[a-z]+$/i.test(q.answer.a)) {
            const fill = 'aeioustrnlhy'.split('');
            const own = Array.from(new Set(q.answer.a.toLowerCase().split('')));
            q.keys = own.concat(fill.filter(c => !own.includes(c)).slice(0, 4)).sort();
        }
        q._mbId = mbId;
        q._mbHash = mbHash;
        
        try { if (q.planStep && window.KidsHubPlanWordProblems && typeof window.KidsHubPlanWordProblems.normalizeTimeEntry === 'function') window.KidsHubPlanWordProblems.normalizeTimeEntry(q); } catch (e) {}
        if (q.kind === 'text' && window.KidsHubSentenceFix && typeof window.KidsHubSentenceFix.attachCheck === 'function') {
            window.KidsHubSentenceFix.attachCheck(q);
        }
        return q;
    }

    window.KidsHubMistakeBank = {
        STORAGE_PREFIX: STORAGE_PREFIX,
        HISTORY_PREFIX: HISTORY_PREFIX,
        INTERVALS: INTERVALS,
        nextIntervalDays: nextIntervalDays,
        sydneyToday: sydneyToday,
        addDays: addDays,
        hashQuestion: hashQuestion,
        load: load,
        save: save,
        recordMistake: recordMistake,
        recordReviewResult: recordReviewResult,
        getDue: getDue,
        toLessonItem: toLessonItem,
        hydrateQuestion: hydrateQuestion,
        stripHtml: stripHtml,
        loadHistory: loadHistory,
        syncLegacy: syncLegacy,
        getAllMistakes: getAllMistakes,
        markReviewed: markReviewed,
        exportJson: exportJson,
        importJson: importJson,
        correctAnswerHTML: correctAnswerHTML
    };

})();
