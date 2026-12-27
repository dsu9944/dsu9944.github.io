(function () {
  let typed = '';
  let lastQKey = '';

  function getQuestionKey() {
    const qObj = window.DAILY?.q || window.q;
    if (qObj) {
      if (qObj.id !== undefined) return String(qObj.id);
      if (qObj.q !== undefined) return String(qObj.q);
    }
    const qEl = document.querySelector('#qText, .qtext, .question, #stageHeader');
    return qEl ? qEl.textContent.trim() : '';
  }

  function getChoiceText(btn) {
    if (!btn) return '';
    // Mixed numbers remain click-only
    if (btn.querySelector('.mixed, .wn')) {
      return btn.textContent || '';
    }
    const numEl = btn.querySelector('.num');
    const denEl = btn.querySelector('.den');
    if (numEl && denEl) {
      return `${numEl.textContent.trim()}/${denEl.textContent.trim()}`;
    }
    return btn.textContent || '';
  }

  function normalizeString(str) {
    if (!str) return '';
    return str
      .trim()
      .replace(/\u00a0/g, '')
      .replace(/\s+/g, '')
      .replace(/−/g, '-');
  }

  function isNumericChoiceText(rawText) {
    const norm = normalizeString(rawText);
    if (!norm) return false;
    if (/\d+\s+\d+/.test(rawText.trim())) return false; // Reject mixed number text with space
    const cleaned = norm.replace(/(°C?|%)+$/gi, '');
    return /^-?\d+(\.\d+)?$/.test(cleaned) ||
           /^-?\d+\/\d+$/.test(cleaned) ||
           /^-?\d{1,2}:\d{2}$/.test(cleaned);
  }

  function getActiveChoiceButtons() {
    const btns = Array.from(document.querySelectorAll('#stage .opt, .opts .opt, [data-opt], [data-ro]'))
      .filter(b => {
        if (!b.offsetWidth || !b.offsetHeight) return false;
        if (b.closest('.ebox')) return false; // Ignore choices inside ebox number pad
        return true;
      });
    return Array.from(new Set(btns));
  }

  function areChoicesNumeric(btns) {
    if (!btns || btns.length < 2) return false;
    return btns.every(b => isNumericChoiceText(getChoiceText(b)));
  }

  function clearTyped() {
    typed = '';
    const box = document.getElementById('typedAnswerBox');
    if (box) box.remove();
  }

  function updateDisplay(noMatch = false) {
    if (!typed) {
      clearTyped();
      return;
    }
    let box = document.getElementById('typedAnswerBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'typedAnswerBox';
      box.className = 'typed-ans-box';
      // Local fix: put the typed-answer box just above the choices, not inside the choices grid,
      // so it does not take a choice slot and push the last choice onto a new row.
      const grid = document.querySelector('#stage .opts') || document.querySelector('.opts') ||
                   document.querySelector('#stage .opt')?.parentElement;
      if (grid && grid.parentElement) {
        grid.parentElement.insertBefore(box, grid);
      } else {
        const stage = document.getElementById('stage');
        if (stage) stage.appendChild(box); else document.body.appendChild(box);
      }
    }

    if (noMatch) {
      box.classList.add('no-match');
      box.textContent = `Your answer: ${typed} — No matching choice`;
    } else {
      box.classList.remove('no-match');
      box.textContent = `Your answer: ${typed}`;
    }
  }

  function findMatchingChoice(typedStr, btns) {
    const typedNorm = normalizeString(typedStr);
    const typedStripped = typedNorm.replace(/(°C?|%)+$/gi, '');

    // 1. Exact normalized match
    for (const btn of btns) {
      const norm = normalizeString(getChoiceText(btn));
      if (typedNorm === norm) return btn;
    }

    // 2. Unit-stripped match if typed has no unit
    const strippedMatches = [];
    for (const btn of btns) {
      const norm = normalizeString(getChoiceText(btn));
      const stripped = norm.replace(/(°C?|%)+$/gi, '');
      if (typedStripped === stripped) {
        strippedMatches.push(btn);
      }
    }
    if (strippedMatches.length === 1) {
      return strippedMatches[0];
    }

    return null;
  }

  const style = document.createElement('style');
  style.textContent = `
    .typed-ans-box {
      margin: 8px auto 12px auto;
      padding: 6px 16px;
      background: #eff6ff;
      border: 2px solid #3b82f6;
      border-radius: 8px;
      font-size: 1.1rem;
      font-weight: 600;
      color: #1e40af;
      display: table;
      text-align: center;
      box-shadow: 0 2px 4px rgba(0,0,0,0.06);
    }
    .typed-ans-box.no-match {
      background: #fef2f2;
      border-color: #ef4444;
      color: #991b1b;
    }
  `;
  document.head.appendChild(style);

  document.addEventListener('click', e => {
    if (e.target.closest('.opt, [data-opt], [data-ro], #nextBtn, #checkBtn, .start-btn, #btnStart')) {
      clearTyped();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;

    // Reset typed state when question changes
    const currentQKey = getQuestionKey();
    if (currentQKey !== lastQKey) {
      lastQKey = currentQKey;
      clearTyped();
    }

    // Bypass if warmup section is active
    const tw = document.getElementById('timesWarm');
    if (tw && !tw.hidden && tw.style.display !== 'none' && tw.offsetWidth > 0) return;

    // Bypass if ebox number pad or non-choice question is active
    const ebox = document.querySelector('.ebox');
    if (ebox && ebox.offsetWidth > 0 && ebox.style.display !== 'none') return;
    if (window.DAILY?.q?.fields || (window.q?.key && !window.q?.opts)) return;

    // Bypass if question is completed
    const isDone = window.DAILY?.q?.done || window.q?.done || document.querySelector('.opt.right, .opt.wrong');
    if (isDone) {
      clearTyped();
      return;
    }

    const btns = getActiveChoiceButtons();
    if (!areChoicesNumeric(btns)) return;

    const key = e.key;
    const allowedKeys = /^[0-9\.\-\/\:\%]$/;

    if (allowedKeys.test(key)) {
      e.preventDefault();
      typed += key;
      updateDisplay(false);
    } else if (key === 'Backspace') {
      e.preventDefault();
      typed = typed.slice(0, -1);
      updateDisplay(false);
    } else if (key === 'Escape') {
      e.preventDefault();
      clearTyped();
    } else if (key === 'Enter') {
      e.preventDefault();
      if (!typed) return;
      const matchBtn = findMatchingChoice(typed, btns);
      if (matchBtn) {
        clearTyped();
        matchBtn.click();
      } else {
        updateDisplay(true);
      }
    }
  });
})();
