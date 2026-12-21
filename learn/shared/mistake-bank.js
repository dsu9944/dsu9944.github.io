(function() {
    'use strict';

    const STORAGE_PREFIX = 'kidsHub.mistakeBank.';
    const INTERVALS = [1, 3, 7];
    const MAX_ITEMS = 60;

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

    function load(child, subject) {
        if (!['ethan', 'alexia'].includes(child) || !['maths', 'english'].includes(subject)) return [];
        try {
            const data = localStorage.getItem(STORAGE_PREFIX + child + '.' + subject);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    }

    function save(child, subject, items) {
        if (!['ethan', 'alexia'].includes(child) || !['maths', 'english'].includes(subject)) return false;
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

    function recordMistake(child, subject, q, it, today) {
        if (!q || q.isExample) return null;
        const items = load(child, subject);
        const qHash = hashQuestion(it.t || '', q.prompt, q.answer);
        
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

        if (items.length > MAX_ITEMS) {
            items.sort((a, b) => a.addedDay.localeCompare(b.addedDay));
            while (items.length > MAX_ITEMS) items.shift();
        }

        save(child, subject, items);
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
        stripHtml: stripHtml
    };

})();
