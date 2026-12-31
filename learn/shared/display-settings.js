(function() {
    'use strict';

    const KEY_BIGGER = 'kh_bigger_text';
    const KEY_CONTRAST = 'kh_high_contrast';

    function applySettings() {
        const bigger = localStorage.getItem(KEY_BIGGER) === 'true';
        const contrast = localStorage.getItem(KEY_CONTRAST) === 'true';

        document.documentElement.classList.toggle('kh-bigger-text', bigger);
        document.documentElement.classList.toggle('kh-high-contrast', contrast);
    }

    function injectStyles() {
        if (document.getElementById('kh-ds-styles')) return;
        const style = document.createElement('style');
        style.id = 'kh-ds-styles';
        style.textContent = `
            html.kh-bigger-text { zoom: 1.15; }
            @supports not (zoom: 1.15) { html.kh-bigger-text { font-size: 120% !important; } }
            html.kh-high-contrast, html.kh-high-contrast body {
                background-color: #000000 !important;
                color: #ffffff !important;
            }
            html.kh-high-contrast *:not(.sf-diff-wrong):not(.sf-diff-right):not(.sph-part):not(.fb-cell-shaded-1):not(.fb-cell-shaded-2):not(.fb-cell-empty):not(.route-stop):not(.kh-ds-toggle-btn):not(.kh-ds-menu):not(.kh-ds-menu *) {
                background-color: #111111 !important;
                color: #ffffff !important;
                border-color: #666666 !important;
            }
            html.kh-high-contrast a, html.kh-high-contrast a * {
                color: #ffff00 !important;
                text-decoration: underline !important;
            }
            html.kh-high-contrast button, html.kh-high-contrast input, html.kh-high-contrast select, html.kh-high-contrast textarea,
            html.kh-high-contrast .card, html.kh-high-contrast .box, html.kh-high-contrast .tag, html.kh-high-contrast .badge,
            html.kh-high-contrast .lbl, html.kh-high-contrast .code, html.kh-high-contrast .opt, html.kh-high-contrast .ebox {
                background-color: #1a1a1a !important;
                color: #ffffff !important;
                border: 1px solid #ffffff !important;
            }
            html.kh-high-contrast .correct, html.kh-high-contrast .correct *,
            html.kh-high-contrast .bg-green-100, html.kh-high-contrast .bg-green-100 *,
            html.kh-high-contrast .bg-emerald-100, html.kh-high-contrast .bg-emerald-100 * {
                background-color: #064e3b !important;
                color: #6ee7b7 !important;
                border-color: #34d399 !important;
            }
            html.kh-high-contrast .wrong, html.kh-high-contrast .wrong *,
            html.kh-high-contrast .incorrect, html.kh-high-contrast .incorrect *,
            html.kh-high-contrast .bg-red-100, html.kh-high-contrast .bg-red-100 * {
                background-color: #7f1d1d !important;
                color: #fca5a5 !important;
                border-color: #f87171 !important;
            }
            html.kh-high-contrast mark.sf-diff-wrong {
                background-color: #7f1d1d !important;
                color: #fca5a5 !important;
                border: 1px solid #f87171 !important;
            }
            html.kh-high-contrast mark.sf-diff-right {
                background-color: #064e3b !important;
                color: #6ee7b7 !important;
                border: 1px solid #34d399 !important;
            }
            html.kh-high-contrast .sf-diff-block, html.kh-high-contrast .sf-diff-block * {
                background-color: #18181b !important;
                color: #f4f4f5 !important;
            }
            html.kh-high-contrast button.sph-part:nth-child(1) {
                background-color: #1e3a8a !important;
                color: #93c5fd !important;
                border: 2px solid #60a5fa !important;
            }
            html.kh-high-contrast button.sph-part:nth-child(2) {
                background-color: #27272a !important;
                color: #f4f4f5 !important;
                border: 2px solid #a1a1aa !important;
            }
            html.kh-high-contrast button.sph-part:nth-child(3) {
                background-color: #4c1d95 !important;
                color: #c4b5fd !important;
                border: 2px solid #a78bfa !important;
            }
            html.kh-high-contrast .fb-bar1-box, html.kh-high-contrast .fb-bar2-box {
                background-color: #000000 !important;
                border: 2px solid #ffffff !important;
            }
            html.kh-high-contrast .fb-cell-shaded-1, html.kh-high-contrast [style*="background:#fb923c"], html.kh-high-contrast [style*="background: rgb(251, 146, 60)"] {
                background-color: #ea580c !important;
                border: 1px solid #ffffff !important;
            }
            html.kh-high-contrast .fb-cell-shaded-2, html.kh-high-contrast [style*="background:#38bdf8"], html.kh-high-contrast [style*="background: rgb(56, 189, 248)"] {
                background-color: #0284c7 !important;
                border: 1px solid #ffffff !important;
            }
            html.kh-high-contrast .fb-cell-empty, html.kh-high-contrast [style*="background:#ffffff"], html.kh-high-contrast [style*="background: rgb(255, 255, 255)"] {
                background-color: #18181b !important;
                border: 1px solid #52525b !important;
            }
            html.kh-high-contrast .route-stop.active, html.kh-high-contrast .palace-route-row .route-stop.active {
                background-color: #b45309 !important;
                color: #fef08a !important;
                border: 2px solid #fde047 !important;
            }
            html.kh-high-contrast .route-stop, html.kh-high-contrast .palace-route-row .route-stop {
                background-color: #27272a !important;
                color: #d4d4d8 !important;
                border: 1px solid #71717a !important;
            }
            html.kh-high-contrast .kh-ds-toggle-btn {
                background-color: #111111 !important;
                color: #ffffff !important;
                border: 2px solid #ffffff !important;
            }
            html.kh-high-contrast .kh-ds-menu {
                background-color: #111111 !important;
                color: #ffffff !important;
                border: 2px solid #ffffff !important;
            }
            html.kh-high-contrast .kh-ds-menu * {
                background-color: transparent !important;
                color: #ffffff !important;
            }
            
            .kh-ds-toggle-btn {
                position: fixed; bottom: 12px; left: 12px; z-index: 99990;
                width: 32px; height: 32px; border-radius: 50%;
                background: #475569; color: #ffffff; border: 2px solid #ffffff;
                font-weight: bold; font-size: 12px; cursor: pointer; opacity: 0.85;
                box-shadow: 0 4px 10px rgba(0,0,0,0.25);
                display: flex; align-items: center; justify-content: center;
                user-select: none;
            }
            .kh-ds-toggle-btn:hover, .kh-ds-toggle-btn:focus-visible { opacity: 1; outline: 3px solid #fbbf24; }
            .kh-ds-menu {
                position: fixed; bottom: 50px; left: 12px; z-index: 99991;
                background: #ffffff; color: #1e293b; border: 1px solid #cbd5e1;
                border-radius: 14px; padding: 12px 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.2);
                font-family: sans-serif; font-size: 0.9rem; min-width: 180px;
            }
            .kh-ds-menu.hidden { display: none !important; }
            .kh-ds-menu label { display: flex; align-items: center; gap: 8px; margin: 8px 0; cursor: pointer; font-weight: 600; }
            .kh-ds-menu input[type="checkbox"] { width: 18px; height: 18px; cursor: pointer; }
        `;
        document.head.appendChild(style);
    }

    function initUI() {
        injectStyles();
        applySettings();

        if (document.getElementById('kh-ds-btn')) return;

        const btn = document.createElement('button');
        btn.id = 'kh-ds-btn';
        btn.className = 'kh-ds-toggle-btn';
        btn.setAttribute('aria-label', 'Display Settings');
        btn.setAttribute('title', 'Display Settings');
        btn.textContent = 'Aa';

        const menu = document.createElement('div');
        menu.id = 'kh-ds-menu';
        menu.className = 'kh-ds-menu hidden';
        menu.setAttribute('role', 'dialog');
        menu.setAttribute('aria-label', 'Display Settings');

        menu.innerHTML = `
            <div style="font-weight:bold;margin-bottom:8px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;">Display Options</div>
            <label><input type="checkbox" id="kh-chk-bigger"> Bigger text</label>
            <label><input type="checkbox" id="kh-chk-contrast"> High contrast</label>
        `;

        document.body.appendChild(btn);
        document.body.appendChild(menu);

        const chkBigger = menu.querySelector('#kh-chk-bigger');
        const chkContrast = menu.querySelector('#kh-chk-contrast');

        chkBigger.checked = localStorage.getItem(KEY_BIGGER) === 'true';
        chkContrast.checked = localStorage.getItem(KEY_CONTRAST) === 'true';

        btn.onclick = (e) => {
            e.stopPropagation();
            menu.classList.toggle('hidden');
        };

        chkBigger.onchange = () => {
            localStorage.setItem(KEY_BIGGER, chkBigger.checked ? 'true' : 'false');
            applySettings();
        };

        chkContrast.onchange = () => {
            localStorage.setItem(KEY_CONTRAST, chkContrast.checked ? 'true' : 'false');
            applySettings();
        };

        document.addEventListener('click', (e) => {
            if (!menu.contains(e.target) && e.target !== btn) {
                menu.classList.add('hidden');
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initUI);
    } else {
        initUI();
    }
})();
