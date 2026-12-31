(function() {
    'use strict';

    const DICT = {
        un: 'not, or opposite', re: 'again', dis: 'not, or opposite', pre: 'before',
        mis: 'wrongly', over: 'too much', super: 'above', ful: 'full of',
        less: 'without', ness: 'state of being', ment: 'act of', ly: 'in that way',
        tion: 'action/state', ous: 'having quality of', ing: 'happening now',
        ed: 'in the past', er: 'person or more', est: 'most', able: 'able to be',
        ible: 'able to be'
    };

    const PREFIXES = ['un', 're', 'dis', 'pre', 'mis', 'over', 'super'];
    const SUFFIXES = ['ness', 'less', 'ful', 'ment', 'tion', 'ous', 'ing', 'able', 'ible', 'est', 'ed', 'er', 'ly'];

    function extractWordParts(q) {
        if (!q) return null;
        const it = q.it || {};
        let prefix = it.prefix || it.pfx || '';
        let suffix = it.suffix || it.sfx || '';
        let base = it.base || it.root || it.word || '';

        const promptText = q.prompt || '';

        if (!base && !prefix && !suffix && promptText) {
            const reAdd = new RegExp("Add\\s+<b>-?([a-zA-Z]+)-?<\\/b>\\s+to\\s+<b>([a-zA-Z]+)<\\/b>", "i");
            const mAdd = promptText.match(reAdd);
            if (mAdd) {
                const aff = mAdd[1].toLowerCase();
                base = mAdd[2];
                if (PREFIXES.includes(aff)) prefix = aff;
                else suffix = aff;
            }

            if (!base && !prefix && !suffix) {
                const reInWord = new RegExp("In\\s+(?:the\\s+word\\s+)?<b>([a-zA-Z]+)<\\/b>,?\\s+what\\s+does\\s+(?:the\\s+)?(?:prefix|suffix)?\\s*<b>-?([a-zA-Z]+)-?<\\/b>\\s+mean", "i");
                const mInWord = promptText.match(reInWord);
                if (mInWord) {
                    const w = mInWord[1].toLowerCase();
                    const aff = mInWord[2].toLowerCase();
                    if (PREFIXES.includes(aff) && w.startsWith(aff)) {
                        prefix = aff;
                        base = w.slice(aff.length);
                    } else if (SUFFIXES.includes(aff) && w.endsWith(aff)) {
                        suffix = aff;
                        base = w.slice(0, w.length - aff.length);
                    } else {
                        base = w;
                        if (PREFIXES.includes(aff)) prefix = aff; else suffix = aff;
                    }
                }
            }

            if (!base && !prefix && !suffix) {
                const reOpp = new RegExp("Which\\s+(?:prefix\\s+makes\\s+the\\s+<b>opposite<\\/b>\\s+of|word\\s+means\\s+<b>not)\\s+[\"“'\\s]*([a-zA-Z]+)[\"”'\\s]*", "i");
                const mOpp = promptText.match(reOpp);
                if (mOpp) {
                    base = mOpp[1];
                    prefix = 'un';
                }
            }

            if (!base && !prefix && !suffix) {
                const reClass = new RegExp("The\\s+suffix\\s+in\\s+<b>([a-zA-Z]+)<\\/b>", "i");
                const mClass = promptText.match(reClass);
                if (mClass) {
                    const w = mClass[1].toLowerCase();
                    for (const sfx of SUFFIXES) {
                        if (w.endsWith(sfx) && w.length > sfx.length) {
                            suffix = sfx;
                            base = w.slice(0, w.length - sfx.length);
                            break;
                        }
                    }
                }
            }

            if (!base && !prefix && !suffix) {
                const reMean = new RegExp("What\\s+does\\s+<b>([a-zA-Z]+)<\\/b>\\s+mean", "i");
                const mMean = promptText.match(reMean);
                if (mMean) {
                    const w = mMean[1].toLowerCase();
                    for (const pfx of PREFIXES) {
                        if (w.startsWith(pfx) && w.length > pfx.length + 2) {
                            prefix = pfx;
                            base = w.slice(pfx.length);
                            break;
                        }
                    }
                    if (!prefix) {
                        for (const sfx of SUFFIXES) {
                            if (w.endsWith(sfx) && w.length > sfx.length + 2) {
                                suffix = sfx;
                                base = w.slice(0, w.length - sfx.length);
                                break;
                            }
                        }
                    }
                }
            }
        }

        if (!base && !prefix && !suffix) return null;

        return { prefix, base, suffix };
    }

    function getCorrectAnsText(q) {
        if (!q) return '';
        let raw = '';
        const choices = q.choices || q.c || q.options || (q.it && (q.it.choices || q.it.c || q.it.options));
        if (choices && Array.isArray(choices)) {
            let idx = q.answer !== undefined ? q.answer : (q.ans !== undefined ? q.ans : q.a);
            if (typeof idx === 'number' || (typeof idx === 'string' && /^\d+$/.test(idx))) {
                const c = choices[Number(idx)];
                if (c !== undefined && c !== null) {
                    raw = typeof c === 'object' ? (c.txt || c.text || c.val || String(c)) : String(c);
                }
            }
        }
        if (!raw && q.answer !== undefined && q.answer !== null) {
            raw = typeof q.answer === 'object' ? (q.answer.txt || q.answer.text || String(q.answer)) : String(q.answer);
        }
        return raw.replace(/<[^>]*>/g, '').toLowerCase().trim();
    }

    function enhanceHint(hintBoxEl, q) {
        if (!q || !hintBoxEl) return;
        const topic = (q.it && q.it.t) || q.sub || q.topic || '';
        const promptText = q.prompt || '';
        if (topic !== 'affix' && topic !== 'affixes' && !promptText.includes('prefix') && !promptText.includes('suffix') && !promptText.includes('opposite')) return;

        const parts = extractWordParts(q);
        if (!parts) return;

        const correctAns = getCorrectAnsText(q);
        const promptLower = promptText.toLowerCase();
        const isMeanPrompt = promptLower.includes('mean');
        const isOppositePrompt = promptLower.includes('opposite');

        const existing = hintBoxEl.querySelector('.sph-container');
        if (existing) existing.remove();

        const container = document.createElement('div');
        container.className = 'sph-container';
        container.style.cssText = 'margin-top:8px;padding:8px 12px;background:#f1f5f9;border-radius:10px;font-size:0.9rem;';

        let html = '<div style="font-weight:bold;margin-bottom:6px;color:#334155;">🧱 Word Parts:</div><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">';

        if (parts.prefix) {
            const pKey = parts.prefix.toLowerCase();
            const mean = DICT[pKey];
            const meanLower = mean ? mean.toLowerCase() : '';
            const revealsAnswer = meanLower && correctAns && (correctAns.includes(meanLower) || meanLower.includes(correctAns));
            const isAnswerMeaning = !mean || isMeanPrompt || isOppositePrompt || revealsAnswer;
            const info = isAnswerMeaning ? `${parts.prefix}- (prefix)` : `${parts.prefix}- = ${mean}`;
            html += `<button type="button" class="sph-part" data-info="${info}" style="background:#dbeafe;color:#1e40af;padding:4px 8px;border:1px solid #93c5fd;border-radius:6px;font-weight:bold;cursor:pointer;">${parts.prefix}-</button>`;
        }
        if (parts.base) {
            html += `<button type="button" class="sph-part" data-info="${parts.base} (base word)" style="background:#e2e8f0;color:#334155;padding:4px 8px;border:1px solid #cbd5e1;border-radius:6px;font-weight:bold;cursor:pointer;">${parts.base}</button>`;
        }
        if (parts.suffix) {
            const sKey = parts.suffix.toLowerCase();
            const mean = DICT[sKey];
            const meanLower = mean ? mean.toLowerCase() : '';
            const revealsAnswer = meanLower && correctAns && (correctAns.includes(meanLower) || meanLower.includes(correctAns));
            const isAnswerMeaning = !mean || isMeanPrompt || isOppositePrompt || revealsAnswer;
            const info = isAnswerMeaning ? `-${parts.suffix} (suffix)` : `-${parts.suffix} = ${mean}`;
            html += `<button type="button" class="sph-part" data-info="${info}" style="background:#ede9fe;color:#5b21b6;padding:4px 8px;border:1px solid #c4b5fd;border-radius:6px;font-weight:bold;cursor:pointer;">-${parts.suffix}</button>`;
        }

        html += '</div><div class="sph-label" style="margin-top:6px;font-size:0.82rem;color:#475569;font-style:italic;">Tap a part for info.</div>';
        container.innerHTML = html;

        container.querySelectorAll('.sph-part').forEach(btn => {
            btn.onclick = () => {
                const info = btn.getAttribute('data-info');
                const lbl = container.querySelector('.sph-label');
                if (lbl) lbl.textContent = info;
            };
        });

        hintBoxEl.appendChild(container);
    }

    window.KidsHubSpellingHints = { enhanceHint, extractWordParts };
})();
