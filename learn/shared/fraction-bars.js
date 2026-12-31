(function() {
    'use strict';

    function parseFractions(q) {
        if (!q) return [{ n: 1, d: 2 }, { n: 1, d: 2 }];
        const fracs = [];

        const rawHTML = (q.prompt || '') + ' ' + (q.vis || '');
        if (rawHTML) {
            const tmp = document.createElement('div');
            tmp.innerHTML = rawHTML;
            const fracNodes = tmp.querySelectorAll('.frac, span.frac');
            fracNodes.forEach(node => {
                const numEl = node.querySelector('.num');
                const denEl = node.querySelector('.den');
                if (numEl && denEl) {
                    const n = parseInt(numEl.textContent.trim(), 10);
                    const d = parseInt(denEl.textContent.trim(), 10);
                    if (n > 0 && d > 0) fracs.push({ n, d });
                }
            });
        }

        const text = rawHTML + ' ' + JSON.stringify(q.it || {});
        if (fracs.length < 2) {
            const reTex = new RegExp("\\\\frac\\s*\\{\\s*(\\d+)\\s*\\}\\s*\\{\\s*(\\d+)\\s*\\}", "g");
            const reHtml = new RegExp("<sup>\\s*(\\d+)\\s*<\\/sup>\\s*&frasl;\\s*<sub>\\s*(\\d+)\\s*<\\/sub>", "gi");
            const reSlash = /(\d+)\/(\d+)/g;

            let m;
            while ((m = reTex.exec(text)) !== null) fracs.push({ n: parseInt(m[1], 10), d: parseInt(m[2], 10) });
            while ((m = reHtml.exec(text)) !== null) fracs.push({ n: parseInt(m[1], 10), d: parseInt(m[2], 10) });
            while ((m = reSlash.exec(text)) !== null) fracs.push({ n: parseInt(m[1], 10), d: parseInt(m[2], 10) });
        }

        const valid = fracs.filter(f => f.d > 0 && f.d <= 24 && f.n <= f.d);
        if (valid.length >= 2) return [valid[0], valid[1]];
        if (valid.length === 1) return [valid[0], { n: valid[0].n, d: valid[0].d }];
        return [{ n: 1, d: 2 }, { n: 1, d: 2 }];
    }

    function createFractionBarWidget(f1, f2) {
        let p1 = f1.d, n1 = f1.n;
        let p2 = f2.d, n2 = f2.n;

        const wrap = document.createElement('div');
        wrap.className = 'fb-widget-container';
        wrap.style.cssText = 'margin:12px 0;padding:12px;background:#f8fafc;border:2px solid #cbd5e1;border-radius:14px;font-family:sans-serif;max-width:100%;box-sizing:border-box;';

        wrap.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span style="font-weight:bold;font-size:0.95rem;color:#334155;">🍕 Interactive Fraction Helper</span>
                <button class="fb-reset-btn" type="button" style="padding:4px 10px;font-size:0.8rem;background:#e2e8f0;border:none;border-radius:8px;cursor:pointer;color:#475569;">Reset</button>
            </div>
            <div style="margin-bottom:10px;">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.85rem;margin-bottom:4px;color:#475569;">
                    <span><b>Bar 1:</b> <span class="fb-f1-label">${n1}/${p1}</span></span>
                    <div style="display:flex;gap:4px;">
                        <button class="fb-split1-2-btn" type="button" style="padding:2px 6px;font-size:0.75rem;background:#3b82f6;color:#fff;border:none;border-radius:6px;cursor:pointer;">Cut in 2</button>
                        <button class="fb-split1-3-btn" type="button" style="padding:2px 6px;font-size:0.75rem;background:#2563eb;color:#fff;border:none;border-radius:6px;cursor:pointer;">Cut in 3</button>
                    </div>
                </div>
                <div class="fb-bar1-box" style="height:32px;display:flex;border:2px solid #1e293b;border-radius:6px;overflow:hidden;background:#fff;"></div>
            </div>
            <div>
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.85rem;margin-bottom:4px;color:#475569;">
                    <span><b>Bar 2:</b> <span class="fb-f2-label">${n2}/${p2}</span></span>
                    <div style="display:flex;gap:4px;">
                        <button class="fb-split2-2-btn" type="button" style="padding:2px 6px;font-size:0.75rem;background:#8b5cf6;color:#fff;border:none;border-radius:6px;cursor:pointer;">Cut in 2</button>
                        <button class="fb-split2-3-btn" type="button" style="padding:2px 6px;font-size:0.75rem;background:#7c3aed;color:#fff;border:none;border-radius:6px;cursor:pointer;">Cut in 3</button>
                    </div>
                </div>
                <div class="fb-bar2-box" style="height:32px;display:flex;border:2px solid #1e293b;border-radius:6px;overflow:hidden;background:#fff;"></div>
            </div>
            <div style="font-size:0.78rem;color:#64748b;margin-top:6px;text-align:center;">Cut pieces into smaller parts to find a common denominator!</div>
        `;

        function renderBars() {
            wrap.querySelector('.fb-f1-label').textContent = `${n1}/${p1}`;
            wrap.querySelector('.fb-f2-label').textContent = `${n2}/${p2}`;

            const b1 = wrap.querySelector('.fb-bar1-box');
            b1.innerHTML = '';
            for (let i = 0; i < p1; i++) {
                const cell = document.createElement('div');
                const isShaded = i < n1;
                cell.className = isShaded ? 'fb-cell-shaded-1' : 'fb-cell-empty';
                cell.style.cssText = `flex:1;border-right:${i < p1 - 1 ? '1px solid #94a3b8' : 'none'};background:${isShaded ? '#fb923c' : '#ffffff'};cursor:pointer;`;
                cell.onclick = () => {
                    if (i < n1) n1 = Math.max(0, n1 - 1);
                    else n1 = Math.min(p1, n1 + 1);
                    renderBars();
                };
                b1.appendChild(cell);
            }

            const b2 = wrap.querySelector('.fb-bar2-box');
            b2.innerHTML = '';
            for (let i = 0; i < p2; i++) {
                const cell = document.createElement('div');
                const isShaded = i < n2;
                cell.className = isShaded ? 'fb-cell-shaded-2' : 'fb-cell-empty';
                cell.style.cssText = `flex:1;border-right:${i < p2 - 1 ? '1px solid #94a3b8' : 'none'};background:${isShaded ? '#38bdf8' : '#ffffff'};cursor:pointer;`;
                cell.onclick = () => {
                    if (i < n2) n2 = Math.max(0, n2 - 1);
                    else n2 = Math.min(p2, n2 + 1);
                    renderBars();
                };
                b2.appendChild(cell);
            }
        }

        function split1(factor) {
            if (p1 * factor <= 36) {
                p1 *= factor;
                n1 *= factor;
                renderBars();
            }
        }

        function split2(factor) {
            if (p2 * factor <= 36) {
                p2 *= factor;
                n2 *= factor;
                renderBars();
            }
        }

        wrap.querySelector('.fb-split1-2-btn').onclick = () => split1(2);
        wrap.querySelector('.fb-split1-3-btn').onclick = () => split1(3);
        wrap.querySelector('.fb-split2-2-btn').onclick = () => split2(2);
        wrap.querySelector('.fb-split2-3-btn').onclick = () => split2(3);

        wrap.querySelector('.fb-reset-btn').onclick = () => {
            p1 = f1.d; n1 = f1.n;
            p2 = f2.d; n2 = f2.n;
            renderBars();
        };

        renderBars();
        return wrap;
    }

    function attachToQuestion(q, stageEl) {
        if (!q) return;
        const topic = (q.it && q.it.t) || q.sub || q.topic || '';
        const isFracQuestion = topic === 'eqfrac' || topic === 'addfrac';
        if (!isFracQuestion) return;

        let host = stageEl || document.body;
        let container = host.querySelector('#fb-interactive-helper');
        if (!container) {
            container = document.createElement('div');
            container.id = 'fb-interactive-helper';
            host.appendChild(container);
        } else {
            container.innerHTML = '';
        }

        const fracs = parseFractions(q);
        container.appendChild(createFractionBarWidget(fracs[0], fracs[1]));
    }

    window.KidsHubFractionBars = { attachToQuestion, createFractionBarWidget, parseFractions };
})();
