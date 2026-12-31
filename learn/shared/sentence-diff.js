(function() {
    'use strict';

    function tokenize(str) {
        if (!str) return [];
        return str.match(/[\w']+|[^\w\s]|\s+/g) || [];
    }

    function getDiffHTML(typedStr, correctStr) {
        const typed = tokenize(typedStr || '');
        const correct = tokenize(correctStr || '');

        const m = typed.length, n = correct.length;
        const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
        for (let i = 0; i < m; i++) {
            for (let j = 0; j < n; j++) {
                if (typed[i] === correct[j]) {
                    dp[i + 1][j + 1] = dp[i][j] + 1;
                } else {
                    dp[i + 1][j + 1] = Math.max(dp[i + 1][j], dp[i][j + 1]);
                }
            }
        }

        let i = m, j = n;
        const lcsTyped = new Array(m).fill(false);
        const lcsCorrect = new Array(n).fill(false);
        while (i > 0 && j > 0) {
            if (typed[i - 1] === correct[j - 1]) {
                lcsTyped[i - 1] = true;
                lcsCorrect[j - 1] = true;
                i--; j--;
            } else if (dp[i - 1][j] >= dp[i][j - 1]) {
                i--;
            } else {
                j--;
            }
        }

        function esc(s) {
            return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }

        let typedHTML = '';
        for (let k = 0; k < m; k++) {
            const tok = esc(typed[k]);
            if (lcsTyped[k] || /^\s+$/.test(typed[k])) {
                typedHTML += tok;
            } else {
                typedHTML += `<mark class="sf-diff-wrong" style="background:#fecaca;color:#991b1b;padding:1px 4px;border-radius:4px;text-decoration:line-through;">${tok}</mark>`;
            }
        }

        let correctHTML = '';
        for (let k = 0; k < n; k++) {
            const tok = esc(correct[k]);
            if (lcsCorrect[k] || /^\s+$/.test(correct[k])) {
                correctHTML += tok;
            } else {
                correctHTML += `<mark class="sf-diff-right" style="background:#bbf7d0;color:#166534;padding:1px 4px;border-radius:4px;font-weight:bold;">${tok}</mark>`;
            }
        }

        return `<div class="sf-diff-block" style="margin:10px 0;padding:10px 12px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;font-size:0.95rem;color:#1e293b;">
            <div style="font-weight:bold;margin-bottom:6px;color:#475569;">🔍 Spot the difference</div>
            <div style="margin-bottom:4px;"><b>Your sentence:</b> ${typedHTML || '<i>(empty)</i>'}</div>
            <div><b>Correct sentence:</b> ${correctHTML}</div>
        </div>`;
    }

    window.KidsHubSentenceDiff = { getDiffHTML, tokenize };
})();