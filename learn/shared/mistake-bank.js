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

    /* ---------- base-ten block pictures in saved mistakes ----------
       Block pictures (SVG with data-thousands/data-hundreds/data-tens/data-ones/data-value) can be
       30,000-56,000 characters, so the old size limit dropped them and a reviewed block question
       came back with no picture. Saved copies now keep only the four block counts (a tiny
       placeholder), and the picture is redrawn when the question is shown again. Saved copies
       that already lost their picture are rebuilt from the saved explanation / answer. */
    const bkMAB_U=7,bkMAB_FACE=70,bkMAB_DEPTH=18;
    function bkmabParse(a,b,c,d){
      let th,h,t,o;
      if(arguments.length<4||d==null){th=0;h=+a||0;t=+b||0;o=+c||0;}
      else{th=+a||0;h=+b||0;t=+c||0;o=+d||0;}
      return {th:Math.max(0,th|0),h:Math.max(0,h|0),t:Math.max(0,t|0),o:Math.max(0,o|0)};
    }
    /* one candidate layout: R = most rows any kind of block may use, maxW = widest a line of groups may be before wrapping to a new line */
    function bkmabLayout(P,R,maxW,build){
      const u=bkMAB_U,face=bkMAB_FACE,depth=bkMAB_DEPTH,pad=6,gap=8,ggap=24,lgap=14;
      const need3d=P.th>0,top=need3d?depth:0;
      const th=P.th,h=P.h,t=P.t,o=P.o;
      const G=[];
      const add=(n,cw,ch,gp,rowsMax,draw,vgp)=>{vgp=vgp==null?gp:vgp;if(!n)return;const cols=Math.ceil(n/rowsMax),rows=Math.ceil(n/cols);
        G.push({n,cols,rows,cw,ch,gp,w:cols*cw+(cols-1)*gp,h:rows*ch+(rows-1)*vgp,vgp,draw});};
      const thD=(x,y)=>{const f=face,dp=depth;let s='';
        s+=`<polygon points="${x},${y} ${x+dp},${y-dp} ${x+f+dp},${y-dp} ${x+f},${y}" fill="#fdba74" stroke="#9a3412" stroke-width="1.5" stroke-linejoin="round"/>`;
        for(let k=1;k<10;k++){
          s+=`<line x1="${x+k*u}" y1="${y}" x2="${x+k*u+dp}" y2="${y-dp}" stroke="#c2410c" stroke-width=".5" opacity=".55"/>`;
          const p=k/10;
          s+=`<line x1="${x+p*dp}" y1="${y-p*dp}" x2="${x+f+p*dp}" y2="${y-p*dp}" stroke="#c2410c" stroke-width=".5" opacity=".55"/>`;
        }
        s+=`<polygon points="${x+f},${y} ${x+f+dp},${y-dp} ${x+f+dp},${y-dp+f} ${x+f},${y+f}" fill="#c2410c" stroke="#9a3412" stroke-width="1.5" stroke-linejoin="round"/>`;
        for(let k=1;k<10;k++){
          s+=`<line x1="${x+f}" y1="${y+k*u}" x2="${x+f+dp}" y2="${y+k*u-dp}" stroke="#7c2d12" stroke-width=".45" opacity=".55"/>`;
          const p=k/10;
          s+=`<line x1="${x+f+p*dp}" y1="${y-p*dp}" x2="${x+f+p*dp}" y2="${y-p*dp+f}" stroke="#7c2d12" stroke-width=".45" opacity=".55"/>`;
        }
        s+=`<rect x="${x}" y="${y}" width="${f}" height="${f}" fill="#fb923c" stroke="#9a3412" stroke-width="2"/>`;
        for(let k=1;k<10;k++)s+=`<line x1="${x+k*u}" y1="${y}" x2="${x+k*u}" y2="${y+f}" stroke="#c2410c" stroke-width=".7"/><line x1="${x}" y1="${y+k*u}" x2="${x+f}" y2="${y+k*u}" stroke="#c2410c" stroke-width=".7"/>`;
        return s;};
      const hD=(x,y)=>{let s=`<rect x="${x}" y="${y}" width="${face}" height="${face}" fill="#fde68a" stroke="#92400e" stroke-width="2"/>`;
        for(let k=1;k<10;k++)s+=`<line x1="${x+k*u}" y1="${y}" x2="${x+k*u}" y2="${y+face}" stroke="#d97706" stroke-width=".7"/><line x1="${x}" y1="${y+k*u}" x2="${x+face}" y2="${y+k*u}" stroke="#d97706" stroke-width=".7"/>`;
        return s;};
      const tD=(x,y)=>`<rect x="${x}" y="${y}" width="${u+2}" height="${face}" fill="#93c5fd" stroke="#1e40af" stroke-width="2"/>`;
      const oD=(x,y)=>{const s=u+3;return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#86efac" stroke="#166534" stroke-width="2"/>`;};
      add(th,face+depth,face,gap,R,thD,depth+7);
      add(h,face,face,gap,R,hD);
      add(t,u+2,face,6,R,tD);
      add(o,u+3,u+3,5,Math.min(R,3),oD);
      /* flow the groups into lines no wider than maxW */
      const lines=[];let cur=null;
      for(const g of G){
        if(cur&&cur.w+ggap+g.w<=maxW){cur.g.push(g);cur.w+=ggap+g.w;}
        else{cur={g:[g],w:g.w};lines.push(cur);}
      }
      let vbW=0;lines.forEach(l=>{vbW=Math.max(vbW,l.w);});
      vbW=Math.max(vbW+2*pad,80);
      let y=pad,s='';
      lines.forEach((l,li)=>{
        const lh=Math.max(...l.g.map(g=>g.h));
        let x=(vbW-l.w)/2;
        l.g.forEach(g=>{
          const gy=y+top+(lh-g.h); /* bottoms line up along the line */
          if(build)for(let i=0;i<g.n;i++){const r=Math.floor(i/g.cols),c=i%g.cols;
            s+=g.draw(x+c*(g.cw+g.gp),gy+r*(g.ch+g.vgp));}
          x+=g.w+ggap;
        });
        y+=top+lh+(li<lines.length-1?lgap:0);
      });
      const vbH=Math.max(y+pad,face*0.5+pad*2);
      return {R,maxW,vbW:Math.round(vbW*10)/10,vbH:Math.round(vbH*10)/10,s,lines:lines.length};
    }
    function bkmabLayouts(P){
      const out=[],seen=new Set();
      for(const R of [1,2,3,4,5,6])for(const maxW of [1e9,820,640,500,400,310]){
        const L=bkmabLayout(P,R,maxW,false),k=L.vbW+'x'+L.vbH;
        if(seen.has(k))continue;seen.add(k);out.push(L);}
      return out;
    }
    /* best candidate for a box availW x availH (css px). Biggest scale wins, but never judged smaller than 0.7 because of height
       (a very short screen scrolls a little rather than shrinking the blocks to dots); scale is capped at 1.4 as before. */
    function bkmabPick(P,availW,availH){
      let best=null;
      for(const L of bkmabLayouts(P)){
        const sw=availW/L.vbW,sh=availH/L.vbH,sc=Math.min(1.4,Math.min(sw,Math.max(sh,0.7)));
        const score=sc-L.lines*0.001-L.vbH*1e-6;
        if(!best||score>best.score)best={L,scale:sc,score};
      }
      best.L=bkmabLayout(P,best.L.R,best.L.maxW,true);
      return best;
    }
    function bkmabHTML(P,L,scale,fitKey){
      const val=P.th*1000+P.h*100+P.t*10+P.o,need3d=P.th>0;
      const label=`base ten blocks: ${P.th} thousands, ${P.h} hundreds, ${P.t} tens, ${P.o} ones`;
      const w=Math.round(L.vbW*scale),hh=Math.round(L.vbH*scale);
      const svg=`<svg class="graph mab" viewBox="0 0 ${L.vbW} ${L.vbH}" width="${w}" height="${hh}" style="width:${w}px;height:${hh}px" aria-label="${label}" data-thousands="${P.th}" data-hundreds="${P.h}" data-tens="${P.t}" data-ones="${P.o}" data-value="${val}"${fitKey?` data-fit="${fitKey}"`:''}>${L.s}</svg>`;
      const key=need3d?`<p class="mabkey"><span>big cube = 1,000</span><span>flat = 100</span><span>long = 10</span><span>little cube = 1</span></p>`:'';
      return `<div class="mabwrap">${svg}${key}</div>`;
    }
    function bkmabSVG(a,b,c,d){
      const P=bkmabParse.apply(null,arguments);
      const best=bkmabPick(P,640,250);
      return bkmabHTML(P,best.L,best.scale,'');
    }

    const MAB_PH = /<div class="mabwrap" data-mab-blocks="(\d+),(\d+),(\d+),(\d+)"><\/div>/g;
    function hasMabPic(h) { return typeof h === 'string' && h.indexOf('data-thousands=') !== -1; }
    function hasMabPlaceholder(h) { return typeof h === 'string' && h.indexOf('data-mab-blocks=') !== -1; }

    /* replace every drawn block picture with a small placeholder holding its counts */
    function compactBlocks(html) {
        if (!hasMabPic(html) || typeof DOMParser === 'undefined') return html;
        try {
            const doc = new DOMParser().parseFromString('<div id="bkRoot">' + html + '</div>', 'text/html');
            const root = doc.getElementById('bkRoot');
            let changed = false;
            Array.from(root.querySelectorAll('svg[data-thousands]')).forEach(svg => {
                const c = ['thousands', 'hundreds', 'tens', 'ones'].map(k => parseInt(svg.getAttribute('data-' + k), 10) || 0);
                const ph = doc.createElement('div');
                ph.className = 'mabwrap';
                ph.setAttribute('data-mab-blocks', c.join(','));
                const wrap = svg.closest('.mabwrap');
                (wrap && root.contains(wrap) ? wrap : svg).replaceWith(ph);
                changed = true;
            });
            return changed ? root.innerHTML : html;
        } catch (e) { return html; }
    }

    /* draw every placeholder again with the page's own mabSVG when it has one, else with the copy above */
    function expandBlocks(html) {
        if (!hasMabPlaceholder(html)) return html;
        return html.replace(MAB_PH, (m, th, h, t, o) => {
            try {
                if (typeof window !== 'undefined' && typeof window.mabSVG === 'function') return window.mabSVG(+th, +h, +t, +o);
            } catch (e) {}
            return bkmabSVG(+th, +h, +t, +o);
        });
    }

    function plain(s) {
        return stripHtml(typeof s === 'string' ? s : (s == null ? '' : String(s))).replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    }

    function isBlockQuestion(d) {
        return !!d && /blocks show/i.test(plain(d.prompt));
    }

    /* work out the block counts of a saved block question whose picture was not kept */
    function recoverBlockCounts(d) {
        const prompt = plain(d.prompt);
        const ex = plain(d.explain);
        const hint = plain(d.hint) + ' ' + plain(d.hint2);
        let m;
        if (/^What number do the blocks show/i.test(prompt)) {
            /* non-standard grouping (10+ hundreds or tens): keep the grouping the explanation describes */
            m = ex.match(/(\d+) hundreds = 1 thousand and \d+ hundreds\. So (\d+) thousands?, /);
            if (m) {
                const w = ex.match(/So (\d+) thousands?, (\d+) hundreds?, (\d+) tens? and (\d+) ones?/);
                if (w) return { th: Math.max(0, +w[1] - 1), h: +m[1], t: +w[3], o: +w[4] };
            }
            m = ex.match(/(\d+) tens = 1 hundred and \d+ tens\. So /);
            if (m) {
                const w = ex.match(/So (\d+) thousands?, (\d+) hundreds?, (\d+) tens? and (\d+) ones?/);
                if (w) return { th: +w[1], h: Math.max(0, +w[2] - 1), t: +m[1], o: +w[4] };
            }
            m = hint.match(/You have (\d+) (hundreds|tens), so trade/);
            const w = ex.match(/^(\d+) thousands?, (\d+) hundreds?, (\d+) tens? and (\d+) ones? =/);
            if (w) return { th: +w[1], h: +w[2], t: +w[3], o: +w[4] };
            let n = null;
            if (d.answer && typeof d.answer === 'object' && d.answer.a != null) n = parseInt(String(d.answer.a).replace(/,/g, ''), 10);
            else if (d.answer != null && typeof d.answer !== 'object') n = parseInt(String(d.answer).replace(/,/g, ''), 10);
            if (n == null || !isFinite(n)) { const b = ex.match(/= (\d+)\s*\.?$/); if (b) n = +b[1]; }
            if (n == null || !isFinite(n) || n < 0) return null;
            const std = { th: Math.floor(n / 1000), h: Math.floor(n / 100) % 10, t: Math.floor(n / 10) % 10, o: n % 10 };
            if (m) { /* non-standard grouping known only from the hint */
                if (m[2] === 'hundreds' && std.th >= 1) return { th: std.th - 1, h: +m[1], t: std.t, o: std.o };
                if (m[2] === 'tens') return { th: std.th, h: Math.max(0, std.h - 1), t: +m[1], o: std.o };
            }
            return std;
        }
        /* "These blocks show a number..." and "Which is the expanded form of the number the blocks show?" */
        m = ex.match(/The blocks show ([\d,]+)/) || ex.match(/^([\d,]+) is (\d+) thousands?/);
        if (!m) return null;
        const n = parseInt(m[1].replace(/,/g, ''), 10);
        if (!isFinite(n)) return null;
        return { th: Math.floor(n / 1000), h: Math.floor(n / 100) % 10, t: Math.floor(n / 10) % 10, o: n % 10 };
    }

    /* returns a copy of saved question data with its block picture(s) present */
    function restoreBlocks(data) {
        if (!data || typeof data !== 'object') return data;
        let d;
        try { d = JSON.parse(JSON.stringify(data)); } catch (e) { return data; }
        try {
            if (hasMabPlaceholder(d.vis)) d.vis = expandBlocks(d.vis);
            if (Array.isArray(d.choices)) d.choices = d.choices.map(c => hasMabPlaceholder(c) ? expandBlocks(c) : c);
            if (isBlockQuestion(d) && !/^Which blocks show/i.test(plain(d.prompt)) && !hasMabPic(d.vis)) {
                const c = recoverBlockCounts(d);
                if (c) {
                    let pic = null;
                    try { if (typeof window !== 'undefined' && typeof window.mabSVG === 'function') pic = window.mabSVG(c.th, c.h, c.t, c.o); } catch (e) {}
                    d.vis = pic || bkmabSVG(c.th, c.h, c.t, c.o);
                }
            }
        } catch (e) {}
        return d;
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
        if (q.vis) {
            const vis = compactBlocks(q.vis);
            if (vis !== q.vis || JSON.stringify(q.vis).length < 30000) {
                data.vis = vis;
            }
        }
        if (Array.isArray(q.choices) && q.choices.some(hasMabPic)) {
            data.choices = q.choices.map(c => compactBlocks(c));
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
                const data = restoreBlocks(h.data || {});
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
        const q = restoreBlocks(JSON.parse(JSON.stringify(bankData)));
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
        compactBlocks: compactBlocks,
        restoreBlocks: restoreBlocks,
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
