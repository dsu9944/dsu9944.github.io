(function() {
    'use strict';

    const STORAGE_PREFIX = 'kidsHub.fluency.';
    const MASTERED_MS = 3500;
    const MIN_MS = 200;
    const MAX_MS = 30000;

    const EthanFacts = [
        // 5s, 6s, 9s (Priority)
        ...[2,3,4,5,6,7,8,9,10,11,12].map(n => ({ id: `e-5x${n}`, group: '5s', label: `5 × ${n}`, prompt: `5 × ${n}`, answer: 5 * n, priority: true })),
        ...[2,3,4,5,6,7,8,9,10,11,12].map(n => ({ id: `e-6x${n}`, group: '6s', label: `6 × ${n}`, prompt: `6 × ${n}`, answer: 6 * n, priority: true })),
        ...[2,3,4,5,6,7,8,9,10,11,12].map(n => ({ id: `e-9x${n}`, group: '9s', label: `9 × ${n}`, prompt: `9 × ${n}`, answer: 9 * n, priority: true })),
        // Supporting Mix
        ...[3,4,5,6,7,8,9].map(n => ({ id: `e-2x${n}`, group: 'Mix', label: `2 × ${n}`, prompt: `2 × ${n}`, answer: 2 * n })),
        ...[3,4,5,6,7,8,9].map(n => ({ id: `e-3x${n}`, group: 'Mix', label: `3 × ${n}`, prompt: `3 × ${n}`, answer: 3 * n })),
        ...[3,4,5,6,7,8,9].map(n => ({ id: `e-4x${n}`, group: 'Mix', label: `4 × ${n}`, prompt: `4 × ${n}`, answer: 4 * n })),
        ...[3,4,5,6,7,8,9].map(n => ({ id: `e-10x${n}`, group: 'Mix', label: `10 × ${n}`, prompt: `10 × ${n}`, answer: 10 * n })),
        // Bridging Tens
        { id: 'e-b1', group: 'Bridges', label: '7 + 8', prompt: '7 + 8', answer: 15 },
        { id: 'e-b2', group: 'Bridges', label: '8 + 6', prompt: '8 + 6', answer: 14 },
        { id: 'e-b3', group: 'Bridges', label: '9 + 5', prompt: '9 + 5', answer: 14 },
        { id: 'e-b4', group: 'Bridges', label: '9 + 7', prompt: '9 + 7', answer: 16 },
        { id: 'e-b5', group: 'Bridges', label: '6 + 7', prompt: '6 + 7', answer: 13 },
        { id: 'e-b6', group: 'Bridges', label: '8 + 9', prompt: '8 + 9', answer: 17 },
        { id: 'e-b7', group: 'Bridges', label: '14 - 6', prompt: '14 - 6', answer: 8 },
        { id: 'e-b8', group: 'Bridges', label: '15 - 8', prompt: '15 - 8', answer: 7 },
        { id: 'e-b9', group: 'Bridges', label: '13 - 7', prompt: '13 - 7', answer: 6 },
        { id: 'e-b10', group: 'Bridges', label: '16 - 9', prompt: '16 - 9', answer: 7 },
        { id: 'e-b11', group: 'Bridges', label: '12 - 5', prompt: '12 - 5', answer: 7 },
        { id: 'e-b12', group: 'Bridges', label: '17 - 8', prompt: '17 - 8', answer: 9 },
        { id: 'e-b13', group: 'Bridges', label: '27 + 6', prompt: '27 + 6', answer: 33 },
        { id: 'e-b14', group: 'Bridges', label: '38 + 5', prompt: '38 + 5', answer: 43 },
        { id: 'e-b15', group: 'Bridges', label: '46 + 7', prompt: '46 + 7', answer: 53 },
        { id: 'e-b16', group: 'Bridges', label: '32 - 5', prompt: '32 - 5', answer: 27 },
        { id: 'e-b17', group: 'Bridges', label: '43 - 6', prompt: '43 - 6', answer: 37 },
        { id: 'e-b18', group: 'Bridges', label: '54 - 8', prompt: '54 - 8', answer: 46 }
    ];

    const AlexiaFacts = [
        // 6s-12s
        ...[6,7,8,9,10,11,12].flatMap(i => 
            [6,7,8,9,10,11,12].map(j => ({ id: `a-${i}x${j}`, group: 'Tables', label: `${i} × ${j}`, prompt: `${i} × ${j}`, answer: i * j }))
        ),
        // Division
        { id: 'a-d1', group: 'Division', label: '42 / 6', prompt: '42 ÷ 6', answer: 7 },
        { id: 'a-d2', group: 'Division', label: '54 / 9', prompt: '54 ÷ 9', answer: 6 },
        { id: 'a-d3', group: 'Division', label: '72 / 8', prompt: '72 ÷ 8', answer: 9 },
        { id: 'a-d4', group: 'Division', label: '84 / 7', prompt: '84 ÷ 7', answer: 12 },
        { id: 'a-d5', group: 'Division', label: '96 / 12', prompt: '96 ÷ 12', answer: 8 },
        { id: 'a-d6', group: 'Division', label: '108 / 9', prompt: '108 ÷ 9', answer: 12 },
        { id: 'a-d7', group: 'Division', label: '132 / 11', prompt: '132 ÷ 11', answer: 12 },
        { id: 'a-d8', group: 'Division', label: '144 / 12', prompt: '144 ÷ 12', answer: 12 },
        { id: 'a-d9', group: 'Division', label: '63 / 7', prompt: '63 ÷ 7', answer: 9 },
        { id: 'a-d10', group: 'Division', label: '56 / 8', prompt: '56 ÷ 8', answer: 7 },
        { id: 'a-d11', group: 'Division', label: '48 / 6', prompt: '48 ÷ 6', answer: 8 },
        { id: 'a-d12', group: 'Division', label: '110 / 10', prompt: '110 ÷ 10', answer: 11 },
        // Percents & Fractions
        { id: 'a-p1', group: 'Parts', label: '10% of 80', prompt: '10% of 80', answer: 8 },
        { id: 'a-p2', group: 'Parts', label: '25% of 40', prompt: '25% of 40', answer: 10 },
        { id: 'a-p3', group: 'Parts', label: '50% of 74', prompt: '50% of 74', answer: 37 },
        { id: 'a-p4', group: 'Parts', label: '20% of 50', prompt: '20% of 50', answer: 10 },
        { id: 'a-p5', group: 'Parts', label: '10% of 130', prompt: '10% of 130', answer: 13 },
        { id: 'a-p6', group: 'Parts', label: '25% of 60', prompt: '25% of 60', answer: 15 },
        { id: 'a-p7', group: 'Parts', label: '75% of 20', prompt: '75% of 20', answer: 15 },
        { id: 'a-f1', group: 'Parts', label: '1/4 of 36', prompt: '1/4 of 36', answer: 9 },
        { id: 'a-f2', group: 'Parts', label: '1/3 of 27', prompt: '1/3 of 27', answer: 9 },
        { id: 'a-f3', group: 'Parts', label: '1/5 of 45', prompt: '1/5 of 45', answer: 9 },
        { id: 'a-f4', group: 'Parts', label: '3/4 of 24', prompt: '3/4 of 24', answer: 18 },
        { id: 'a-f5', group: 'Parts', label: '2/3 of 18', prompt: '2/3 of 18', answer: 12 },
        { id: 'a-f6', group: 'Parts', label: '1/6 of 42', prompt: '1/6 of 42', answer: 7 },
        { id: 'a-f7', group: 'Parts', label: '1/8 of 64', prompt: '1/8 of 64', answer: 8 }
    ];

    const CSS = `
        #fluencySprintOverlay { position: fixed; inset: 0; background: #fff; z-index: 2000; display: none; flex-direction: column; font-family: sans-serif; }
        .fs-header { padding: 1rem; background: #f8f9fa; border-bottom: 2px solid #eee; display: flex; justify-content: space-between; align-items: center; }
        .fs-timer { font-size: 1.5rem; font-weight: bold; color: #d9534f; }
        .fs-play-area { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 2rem; }
        .fs-prompt { font-size: 4rem; font-weight: bold; margin-bottom: 1.5rem; color: #333; }
        .fs-input-wrap { position: relative; margin-bottom: 2rem; }
        #fsInput { font-size: 3rem; width: 200px; text-align: center; border: 3px solid #ddd; border-radius: 12px; padding: 0.5rem; outline: none; }
        #fsInput:focus { border-color: #5bc0de; }
        .fs-keypad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; max-width: 300px; }
        .fs-key { padding: 1.2rem; font-size: 1.5rem; border: 1px solid #ccc; border-radius: 8px; background: #fff; cursor: pointer; -webkit-tap-highlight-color: transparent; }
        .fs-key:active { background: #eee; }
        .fs-key.go { background: #5cb85c; color: #fff; border-color: #4cae4c; }
        .fs-feedback { height: 3rem; font-size: 1.5rem; font-weight: bold; margin-top: 1rem; }
        .fs-summary { display: none; padding: 2rem; overflow-y: auto; text-align: center; }
        .fs-heatmap { display: flex; flex-wrap: wrap; gap: 4px; justify-content: center; margin: 2rem 0; }
        .fs-dot { width: 24px; height: 24px; border-radius: 4px; cursor: help; position: relative; }
        .fs-dot:hover::after { content: attr(data-tip); position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); background: #333; color: #fff; padding: 4px 8px; border-radius: 4px; font-size: 12px; white-space: nowrap; z-index: 10; }
        .dot-fast { background: #5cb85c; }
        .dot-slow { background: #f0ad4e; }
        .dot-miss { background: #d9534f; }
        .dot-none { background: #e0e0e0; }
        .fs-btn { padding: 0.8rem 1.5rem; border-radius: 8px; border: none; cursor: pointer; font-weight: bold; font-size: 1rem; }
        .fs-btn-primary { background: #5bc0de; color: #fff; }
        .fs-btn-ghost { background: #eee; color: #666; }
    `;

    const state = {
        child: null,
        stats: {},
        currentFact: null,
        startTime: 0,
        timer: 120,
        interval: null,
        session: { correct: 0, total: 0, history: [] }
    };

    function loadStats(child) {
        try {
            const raw = localStorage.getItem(STORAGE_PREFIX + child.toLowerCase());
            return raw ? JSON.parse(raw) : {};
        } catch (e) { return {}; }
    }

    function saveStats(child, stats) {
        try {
            localStorage.setItem(STORAGE_PREFIX + child.toLowerCase(), JSON.stringify(stats));
        } catch (e) {}
    }

    function getFacts(child) {
        return child.toLowerCase() === 'ethan' ? EthanFacts : AlexiaFacts;
    }

    function pickNextFact(child, stats, lastId) {
        const facts = getFacts(child);
        const weighted = [];
        
        facts.forEach(f => {
            if (f.id === lastId) return;
            const s = stats[f.id] || { attempts: 0, correct: 0, avgMs: 0 };
            let weight = 1.5;

            if (!s.attempts) {
                weight = 5;
                if (child.toLowerCase() === 'ethan' && f.priority) weight += 2;
            } else {
                const acc = s.correct / s.attempts;
                if (acc < 0.85) weight = 12;
                else if (s.avgMs > MASTERED_MS) weight = 9;
            }

            for (let i = 0; i < weight * 10; i++) weighted.push(f);
        });

        return weighted[Math.floor(Math.random() * weighted.length)];
    }

    function recordAnswer(child, factId, ok, ms) {
        const stats = loadStats(child);
        const s = stats[factId] || { attempts: 0, correct: 0, avgMs: 0, lastSeen: '' };
        
        s.attempts++;
        if (ok) s.correct++;
        
        const clampedMs = Math.max(MIN_MS, Math.min(MAX_MS, ms));
        if (s.attempts === 1) {
            s.avgMs = clampedMs;
        } else {
            s.avgMs = Math.round(s.avgMs * 0.65 + clampedMs * 0.35);
        }
        s.lastSeen = new Date().toISOString();
        
        stats[factId] = s;
        saveStats(child, stats);
        return s;
    }

    function getHint(child, fact) {
        if (child.toLowerCase() === 'ethan') {
            // Ethan: 1-2 short steps using question numbers
            if (fact.group === 'Bridges') {
                if (fact.prompt.includes('+')) {
                    const parts = fact.prompt.split('+').map(n => parseInt(n.trim()));
                    const toTen = 10 - parts[0];
                    return `Make 10: ${parts[0]} + ${toTen}, then add the rest.`;
                }
                return `Take away to 10 first.`;
            }
            if (fact.group === '9s') return `10 groups of ${fact.prompt.split('×')[1]} minus 1 group.`;
            return `Think of ${fact.prompt} as groups.`;
        } else {
            // Alexia: Step-by-step
            if (fact.group === 'Parts') {
                if (fact.prompt.includes('%')) return `10% is divide by 10. Use that to find the rest.`;
                return `Divide by the bottom number, then multiply by the top.`;
            }
            if (fact.group === 'Division') return `How many ${fact.prompt.split('÷')[1]}s make ${fact.prompt.split('÷')[0]}?`;
            return `Break it down: ${fact.prompt}`;
        }
    }

    function renderHeatmap(child) {
        const facts = getFacts(child);
        const stats = loadStats(child);
        const groups = {};
        facts.forEach(f => {
            if (!groups[f.group]) groups[f.group] = [];
            groups[f.group].push(f);
        });

        let html = '';
        for (const [name, list] of Object.entries(groups)) {
            html += `<div style="margin-bottom:1rem"><div style="font-size:0.8rem;color:#666;margin-bottom:4px">${name}</div><div class="fs-heatmap">`;
            list.forEach(f => {
                const s = stats[f.id];
                let cls = 'dot-none';
                let tip = `${f.label}: Not tried yet`;
                if (s && s.attempts > 0) {
                    const acc = s.correct / s.attempts;
                    if (acc < 0.85) cls = 'dot-miss';
                    else if (s.avgMs > MASTERED_MS) cls = 'dot-slow';
                    else cls = 'dot-fast';
                    tip = `${f.label}: ${Math.round(s.avgMs/100)/10}s avg`;
                }
                html += `<div class="fs-dot ${cls}" data-tip="${tip}"></div>`;
            });
            html += `</div></div>`;
        }
        return html;
    }

    function nextQuestion() {
        const feedbackEl = document.getElementById('fsFeedback');
        const inputEl = document.getElementById('fsInput');
        feedbackEl.textContent = '';
        inputEl.value = '';
        inputEl.disabled = false;
        inputEl.focus();

        state.currentFact = pickNextFact(state.child, loadStats(state.child), state.currentFact?.id);
        document.getElementById('fsPrompt').textContent = state.currentFact.prompt;
        state.startTime = Date.now();
    }

    function handleAnswer() {
        const inputEl = document.getElementById('fsInput');
        if (inputEl.disabled || !inputEl.value) return;

        const val = parseInt(inputEl.value);
        const ms = Date.now() - state.startTime;
        const isCorrect = val === state.currentFact.answer;
        
        inputEl.disabled = true;
        state.session.total++;
        if (isCorrect) state.session.correct++;
        
        recordAnswer(state.child, state.currentFact.id, isCorrect, ms);

        const feedbackEl = document.getElementById('fsFeedback');
        if (isCorrect) {
            feedbackEl.innerHTML = '<span style="color:#5cb85c">✓ Correct!</span>';
            setTimeout(nextQuestion, 650);
        } else {
            feedbackEl.innerHTML = `<span style="color:#f0ad4e">It's ${state.currentFact.answer} — we'll try again soon.</span><br><small style="color:#888">${getHint(state.child, state.currentFact)}</small>`;
            setTimeout(nextQuestion, 1500);
        }
    }

    function endSprint() {
        clearInterval(state.interval);
        document.querySelector('.fs-play-area').style.display = 'none';
        const summary = document.getElementById('fsSummary');
        summary.style.display = 'block';
        
        const accuracy = state.session.total ? Math.round((state.session.correct / state.session.total) * 100) : 0;
        summary.innerHTML = `
            <h2>Sprint Complete!</h2>
            <div style="font-size:1.2rem; margin: 1rem 0;">
                You got <strong>${state.session.correct}</strong> facts right out of ${state.session.total} (${accuracy}%).
            </div>
            <div style="margin: 2rem 0;">
                <h3>Your Progress Map</h3>
                <div id="fsHeatmap">${renderHeatmap(state.child)}</div>
            </div>
            <div style="display:flex; gap:10px; justify-content:center;">
                <button class="fs-btn fs-btn-primary" onclick="KidsHubFluencySprint.open('${state.child}')">Sprint Again</button>
                <button class="fs-btn fs-btn-ghost" onclick="KidsHubFluencySprint.close()">Back to Hub</button>
            </div>
        `;
    }

    const KidsHubFluencySprint = {
        loadStats,
        saveStats,
        recordAnswer,
        getFacts,
        pickNextFact,

        mountHomeCard(containerEl, child, opts) {
            opts = opts || {};
            if (opts.mini) {
                const existingMini = containerEl.querySelector('#fluencySprintCard');
                if (existingMini) existingMini.remove();
                const card = document.createElement('div');
                card.id = 'fluencySprintCard';
                card.className = 'card';
                card.style.cssText = 'margin-top:12px;';
                const mins = opts.minutes || 20;
                const label = opts.continueMini ? 'Keep going' : 'Start mini lesson';
                card.innerHTML = `<b>Mini lesson</b><div class="small" style="margin-top:4px;color:#6b7280;">about ${mins} min · instead of the full lesson</div><div class="row" style="margin-top:12px;justify-content:center"><button type="button" id="openMiniLessonBtn" class="btn huge">${label}</button></div>`;
                containerEl.appendChild(card);
                const btn = card.querySelector('#openMiniLessonBtn');
                if (btn) btn.onclick = () => { if (typeof opts.onStart === 'function') opts.onStart(); };
                return;
            }

            if (!containerEl) return;
            if (!document.getElementById('fsSprintStyles')) {
                const style = document.createElement('style');
                style.id = 'fsSprintStyles';
                style.textContent = CSS;
                document.head.appendChild(style);
            }
            const existing = containerEl.querySelector('#fluencySprintCard');
            if (existing) existing.remove();
            const stats = loadStats(child);
            const totalFacts = getFacts(child).length;
            const mastered = Object.values(stats).filter(s => s && s.attempts > 0 && (s.correct / s.attempts) >= 0.85 && s.avgMs <= MASTERED_MS).length;
            const card = document.createElement('div');
            card.id = 'fluencySprintCard';
            card.className = 'card';
            card.style.cssText = 'background:#fffbeb; border-radius:16px; padding:16px; margin-top:12px; border:2px solid #fde68a;';
            card.innerHTML = `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
                    <div style="flex:1; min-width:200px;">
                        <b style="font-size:1.05rem; color:#92400e;">⚡ 2-Min Fluency Sprint</b>
                        <div class="small" style="color:#78350f; margin-top:2px;">Low-stress warm-up that practises your tricky &amp; slow facts · ${mastered} / ${totalFacts} fast &amp; accurate</div>
                    </div>
                    <button type="button" id="openFluencySprintBtn" class="btn orange">⚡ Start 2-Min Fluency Sprint</button>
                </div>
            `;
            containerEl.appendChild(card);
            const btn = card.querySelector('#openFluencySprintBtn');
            if (btn) btn.onclick = () => this.open(child);
        },

        open(child) {
            state.child = child;
            state.timer = 120;
            state.session = { correct: 0, total: 0, history: [] };
            
            let overlay = document.getElementById('fluencySprintOverlay');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'fluencySprintOverlay';
                const style = document.createElement('style');
                style.textContent = CSS;
                document.head.appendChild(style);
                document.body.appendChild(overlay);
            }

            overlay.innerHTML = `
                <div class="fs-header">
                    <div class="fs-timer" id="fsTimer">2:00</div>
                    <div style="display:flex; gap:10px;">
                        <button class="fs-btn fs-btn-ghost" id="fsEndBtn">Finish & see map</button>
                        <button class="fs-btn fs-btn-ghost" id="fsCloseBtn">✕</button>
                    </div>
                </div>
                <div class="fs-play-area">
                    <div class="fs-prompt" id="fsPrompt"></div>
                    <div class="fs-input-wrap">
                        <input type="number" id="fsInput" inputmode="numeric" pattern="[0-9]*">
                    </div>
                    <div class="fs-keypad">
                        ${[1,2,3,4,5,6,7,8,9].map(n => `<button class="fs-key" data-val="${n}">${n}</button>`).join('')}
                        <button class="fs-key" data-val="del">⌫</button>
                        <button class="fs-key" data-val="0">0</button>
                        <button class="fs-key go" data-val="go">GO</button>
                    </div>
                    <div class="fs-feedback" id="fsFeedback"></div>
                </div>
                <div class="fs-summary" id="fsSummary"></div>
            `;

            overlay.style.display = 'flex';
            
            const inputEl = document.getElementById('fsInput');
            inputEl.onkeydown = (e) => { if (e.key === 'Enter') handleAnswer(); };
            
            document.querySelectorAll('.fs-key').forEach(btn => {
                btn.onclick = (e) => {
                    const val = e.target.dataset.val;
                    if (val === 'go') handleAnswer();
                    else if (val === 'del') inputEl.value = inputEl.value.slice(0, -1);
                    else if (inputEl.value.length < 5) inputEl.value += val;
                    inputEl.focus();
                };
            });

            document.getElementById('fsEndBtn').onclick = endSprint;
            document.getElementById('fsCloseBtn').onclick = () => this.close();

            state.interval = setInterval(() => {
                state.timer--;
                const m = Math.floor(state.timer / 60);
                const s = state.timer % 60;
                document.getElementById('fsTimer').textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
                if (state.timer <= 0) endSprint();
            }, 1000);

            nextQuestion();
        },

        close() {
            clearInterval(state.interval);
            const overlay = document.getElementById('fluencySprintOverlay');
            if (overlay) overlay.style.display = 'none';
        }
    };

    window.KidsHubFluencySprint = KidsHubFluencySprint;
})();
