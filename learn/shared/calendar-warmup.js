/* Ethan's calendar warm-up at the start of daily English (preview only).
   TEACH first (short Learn step with pictures and tap-in-order activities), then practise.
   Months of the year in order, days of the week in order, how many days are in
   each month (February 28, or 29 in a leap year), and Australian seasons.
   Shown once a day for 14 days from the first day it appears; after that it keeps
   showing until he is consistently right (at least 90% first-try correct on each of
   the last 3 days he did it). A wrong answer goes to the back of the day's queue
   and comes back until it is right. Results stay in this browser (localStorage). */
(function(){
  'use strict';
  if(!/\/ethan\/english(\/|$)/.test(location.pathname)) return;

  const KEY='kidsHub.p.ethan.calWarm';
  const WINDOW_DAYS=14;
  const MASTER_PCT=90;

  const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const DIM=[31,28,31,30,31,30,31,31,30,31,30,31];
  const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const DS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const SEASONS={Summer:[11,0,1], Autumn:[2,3,4], Winter:[5,6,7], Spring:[8,9,10]};
  const SEASON_NAMES=['Summer','Autumn','Winter','Spring'];
  const SC={
    Summer:{bg:'#fef3c7', edge:'#f59e0b', ink:'#92400e'},
    Autumn:{bg:'#ffedd5', edge:'#ea580c', ink:'#9a3412'},
    Winter:{bg:'#dbeafe', edge:'#3b82f6', ink:'#1e40af'},
    Spring:{bg:'#dcfce7', edge:'#22c55e', ink:'#166534'}
  };

  const ord=n=>{ const s=['th','st','nd','rd'], v=n%100; return n+(s[(v-20)%10]||s[v]||s[0]); };
  const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
  const seasonOf=mi=>{ for(const s of SEASON_NAMES) if(SEASONS[s].indexOf(mi)>=0) return s; };
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* ---------- dates / storage ---------- */
  function today(){
    try{ if(typeof TODAY==='string' && /^\d{4}-\d{2}-\d{2}$/.test(TODAY)) return TODAY; }catch(e){}
    try{ const q=new URLSearchParams(location.search).get('date'); if(q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q; }catch(e){}
    const d=new Date();
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  function parseD(s){ const a=String(s).split('-'); return Date.UTC(+a[0], +a[1]-1, +a[2]); }
  function dayNumber(start, day){ return Math.round((parseD(day)-parseD(start))/86400000)+1; }
  function load(){ try{ const o=JSON.parse(localStorage.getItem(KEY)||'{}'); return (o&&typeof o==='object')?o:{}; }catch(e){ return {}; } }
  function save(s){ try{ localStorage.setItem(KEY, JSON.stringify(s)); }catch(e){} }

  function completedDays(store){
    const d=store.days||{};
    return Object.keys(d).filter(k=>d[k]&&d[k].done&&typeof d[k].pct==='number').sort();
  }
  function isMastered(store){
    const c=completedDays(store);
    if(c.length<3) return false;
    return c.slice(-3).every(k=>store.days[k].pct>=MASTER_PCT);
  }
  function scheduled(store, day){
    if(!store.start) return true;
    const n=dayNumber(store.start, day);
    if(n<1) return true;
    if(n<=WINDOW_DAYS) return true;
    return !isMastered(store);
  }

  /* ---------- gradual build: teaching level ----------
     2 = lots of teaching (first days, or recent first-try under 70%)
     1 = some teaching (recent first-try 70-89%)
     0 = light teaching (recent first-try 90% or more) */
  function teachLevel(store, day){
    const c=completedDays(store).filter(k=>k<day);
    const n=store.start?dayNumber(store.start, day):1;
    if(!c.length || n<=2) return 2;
    if(c.length<2) return 2;
    const last=c.slice(-2).map(k=>store.days[k].pct);
    const avg=(last[0]+last[1])/2;
    if(avg<70) return 2;
    if(avg<90) return 1;
    return 0;
  }

  /* ---------- question bank ---------- */
  let BANK=null;
  function bank(){
    if(BANK) return BANK;
    const b={};
    const add=q=>{ b[q.id]=q; };
    MONTHS.forEach((m,i)=>{
      const nx=MONTHS[(i+1)%12], pv=MONTHS[(i+11)%12];
      add({id:'m_after_'+i, topic:'month', mode:'choice', pic:'months', prompt:'Which month comes after '+m+'?', answer:nx,
        pool:MONTHS, explain:nx+' comes after '+m+'.', hlMonth:(i+1)%12, lvl:1});
      add({id:'m_before_'+i, topic:'month', mode:'choice', pic:'months', prompt:'Which month comes before '+m+'?', answer:pv,
        pool:MONTHS, explain:pv+' comes before '+m+'.', hlMonth:(i+11)%12, lvl:1});
      add({id:'m_nth_'+(i+1), topic:'month', mode:'choice', pic:'months', prompt:'Which is the '+ord(i+1)+' month of the year?', answer:m,
        pool:MONTHS, explain:m+' is the '+ord(i+1)+' month.', hlMonth:i, lvl:1});
      add({id:'m_num_'+i, topic:'month', mode:'number', pic:'months', prompt:'What number month is '+m+'?', answer:i+1,
        explain:m+' is the '+ord(i+1)+' month, so it is month number '+(i+1)+'.', hlMonth:i, lvl:2});
    });
    add({id:'m_first', topic:'month', mode:'choice', pic:'months', prompt:'Which is the first month of the year?', answer:'January',
      pool:MONTHS, explain:'January is the first month of the year.', hlMonth:0, lvl:0, easy:true});
    add({id:'m_last', topic:'month', mode:'choice', pic:'months', prompt:'Which is the last month of the year?', answer:'December',
      pool:MONTHS, explain:'December is the last month of the year.', hlMonth:11, lvl:0, easy:true});

    DAYS.forEach((d,i)=>{
      const nx=DAYS[(i+1)%7], pv=DAYS[(i+6)%7], t2=DAYS[(i+2)%7];
      add({id:'d_after_'+i, topic:'day', mode:'choice', pic:'days', prompt:'Which day comes after '+d+'?', answer:nx,
        pool:DAYS, explain:nx+' comes after '+d+'.', hlDay:(i+1)%7, lvl:1});
      add({id:'d_before_'+i, topic:'day', mode:'choice', pic:'days', prompt:'Which day comes before '+d+'?', answer:pv,
        pool:DAYS, explain:pv+' comes before '+d+'.', hlDay:(i+6)%7, lvl:1});
      add({id:'d_aftertom_'+i, topic:'day', mode:'choice', pic:'days', prompt:'Today is '+d+'. What day is the day after tomorrow?', answer:t2,
        pool:DAYS, explain:'Tomorrow is '+nx+'. The day after tomorrow is '+t2+'.', hlDay:(i+2)%7, lvl:2});
    });
    add({id:'d_weekend', topic:'day', mode:'choice', pic:'days', prompt:'Which two days are the weekend?', answer:'Saturday and Sunday',
      fixed:['Saturday and Sunday','Monday and Tuesday','Wednesday and Thursday','Thursday and Friday'],
      explain:'Saturday and Sunday are the weekend.', hlDay:5, hlDay2:6, lvl:0, easy:true});

    MONTHS.forEach((m,i)=>{
      if(i===1){
        add({id:'dim_1', topic:'dim', mode:'number', pic:'knuckle', prompt:'How many days does February usually have?', answer:28,
          explain:'February usually has 28 days. In a leap year it has 29.', hlMonth:1, lvl:1});
        add({id:'dim_feb_leap', topic:'dim', mode:'number', pic:'knuckle', prompt:'How many days does February have in a leap year?', answer:29,
          explain:'In a leap year, February has 29 days.', hlMonth:1, lvl:2});
      } else {
        const n=DIM[i];
        const tip=n===30 ? 'Remember: 30 days has September, April, June and November.'
                         : 'Knuckle months have 31 days.';
        add({id:'dim_'+i, topic:'dim', mode:'number', pic:'knuckle', prompt:'How many days are in '+m+'?', answer:n,
          explain:m+' has '+n+' days. '+tip, hlMonth:i, lvl:1});
      }
    });

    MONTHS.forEach((m,i)=>{
      const s=seasonOf(i);
      add({id:'s_of_'+i, topic:'season', mode:'choice', pic:'wheel', prompt:'In Australia, which season is '+m+' in?', answer:s,
        pool:SEASON_NAMES, explain:m+' is in '+s.toLowerCase()+'. In Australia, '+s.toLowerCase()+' is '+list(SEASONS[s].map(k=>MONTHS[k]))+'.', hlMonth:i, hlSeason:s, lvl:1});
    });
    SEASON_NAMES.forEach(s=>{
      const inS=SEASONS[s].map(k=>MONTHS[k]);
      add({id:'s_month_'+s.toLowerCase(), topic:'season', mode:'choice', pic:'wheel', prompt:'Which month is in '+s.toLowerCase()+' in Australia?',
        answerAny:inS, answer:inS[0], pool:MONTHS, explain:s+' in Australia is '+list(inS)+'.', hlSeason:s, lvl:1});
    });
    add({id:'s_xmas', topic:'season', mode:'choice', pic:'wheel', prompt:'In Australia, which season is Christmas in?', answer:'Summer',
      pool:SEASON_NAMES, explain:'Christmas is in December. December is in summer.', hlMonth:11, hlSeason:'Summer', lvl:0, easy:true});
    add({id:'s_easter', topic:'season', mode:'choice', pic:'wheel', prompt:'In Australia, which season is Easter usually in?', answer:'Autumn',
      pool:SEASON_NAMES, explain:'Easter is usually in April. April is in autumn.', hlMonth:3, hlSeason:'Autumn', lvl:0, easy:true});
    BANK=b;
    return b;
  }

  function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); const t=a[i]; a[i]=a[j]; a[j]=t; } return a; }

  function choicesFor(q){
    if(q.mode!=='choice') return null;
    if(q.fixed) return {choices:shuffle(q.fixed), correct:q.answer};
    const correct=q.answerAny ? q.answerAny[Math.floor(Math.random()*q.answerAny.length)] : q.answer;
    let others=q.pool.filter(x=>x!==correct && !(q.answerAny&&q.answerAny.indexOf(x)>=0));
    others=shuffle(others).slice(0,3);
    return {choices:shuffle([correct].concat(others)), correct:correct};
  }

  /* 9 questions: 3 seasons, 3 months, 2 days-in-month, 1 days of the week. */
  const PER_DAY={season:3, month:3, dim:2, day:1};
  function pickQueue(store, day, level){
    const b=bank(), items=store.items||{};
    const byTopic={month:[], day:[], dim:[], season:[]};
    Object.keys(b).forEach(id=>byTopic[b[id].topic].push(id));
    const seed=Math.round(parseD(day)/86400000);
    const out=[];
    Object.keys(PER_DAY).forEach((t,ti)=>{
      const ids=byTopic[t], want=PER_DAY[t];
      const weight=id=>{ const s=items[id]; if(!s) return 0; return (s.miss||0)*2-(s.ok||0); };
      const missed=ids.filter(id=>weight(id)>0).sort((a,c)=>weight(c)-weight(a) || a.localeCompare(c));
      const take=missed.slice(0, Math.min(want-1, missed.length)); /* keep at least one fresh item */
      if(level===2){
        const easyWant=t==='season'?2:(t==='month'?1:0);
        shuffle(ids.filter(id=>b[id].easy && take.indexOf(id)<0)).forEach(id=>{
          if(take.filter(x=>b[x].easy).length<easyWant && take.length<want) take.push(id);
        });
      }
      const maxLvl=level===2?1:2;
      let rest=ids.filter(id=>take.indexOf(id)<0 && missed.indexOf(id)<0 && (b[id].lvl||0)<=maxLvl && !(level<2 && b[id].easy));
      if(rest.length<want) rest=ids.filter(id=>take.indexOf(id)<0 && missed.indexOf(id)<0 && take.indexOf(id)<0);
      const off=rest.length?((seed*(ti+1))%rest.length+rest.length)%rest.length:0;
      const rotated=rest.slice(off).concat(rest.slice(0,off));
      rotated.forEach(id=>{ if(take.length<want && take.indexOf(id)<0) take.push(id); });
      missed.forEach(id=>{ if(take.length<want && take.indexOf(id)<0) take.push(id); });
      ids.forEach(id=>{ if(take.length<want && take.indexOf(id)<0) take.push(id); });
      take.forEach(id=>out.push(id));
    });
    return shuffle(out);
  }

  /* ---------- Learn step ----------
     Screens: season (wheel), months (tap in order), knuckle (days in each month), days (tap in order).
     Seasons and months are weighted most. The topic missed most recently goes first. */
  function recentMissTopic(store){
    const items=store.items||{}, b=bank();
    let best=null, bestDay='';
    Object.keys(items).forEach(id=>{
      const it=items[id];
      if(it && it.lastMiss && b[id] && it.lastMiss>=bestDay){ bestDay=it.lastMiss; best=b[id].topic; }
    });
    return best;
  }
  function buildLearn(store, day, level){
    const n=store.start?dayNumber(store.start, day):1;
    const k=((n-1)%4+4)%4;
    let screens;
    if(level===2){
      screens = k===0 ? ['season','months'] : k===1 ? ['months','season'] : k===2 ? ['season','knuckle'] : ['months','days'];
    } else if(level===1){
      screens = [k%2===0 ? 'season' : 'months'];
    } else {
      screens = [['season'],['months'],['knuckle'],['days']][k];
    }
    const mt=recentMissTopic(store);
    const map={season:'season', month:'months', dim:'knuckle', day:'days'};
    if(mt && map[mt]){
      const s=map[mt];
      screens=[s].concat(screens.filter(x=>x!==s)).slice(0, screens.length);
    }
    return screens;
  }

  /* ---------- pictures ---------- */
  function icon(kind, x, y, s){
    const t='translate('+x+','+y+') scale('+s+')';
    if(kind==='Summer') return '<g transform="'+t+'"><g stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round">'+
      [0,45,90,135,180,225,270,315].map(a=>'<line x1="0" y1="-10" x2="0" y2="-14" transform="rotate('+a+')"/>').join('')+
      '</g><circle r="7" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.5"/></g>';
    if(kind==='Autumn') return '<g transform="'+t+'"><path d="M0,-13 C9,-9 12,0 0,12 C-12,0 -9,-9 0,-13 Z" fill="#f97316" stroke="#c2410c" stroke-width="1.2"/>'+
      '<path d="M0,-10 L0,15" stroke="#7c2d12" stroke-width="1.3" stroke-linecap="round"/><path d="M0,-2 L5,-6 M0,2 L-5,-2" stroke="#7c2d12" stroke-width="1"/></g>';
    if(kind==='Winter') return '<g transform="'+t+'" stroke="#3b82f6" stroke-width="2" stroke-linecap="round">'+
      [0,60,120].map(a=>'<g transform="rotate('+a+')"><line x1="0" y1="-13" x2="0" y2="13"/><path d="M-3.5,-9 L0,-5.5 L3.5,-9 M-3.5,9 L0,5.5 L3.5,9" fill="none"/></g>').join('')+'</g>';
    return '<g transform="'+t+'">'+[0,72,144,216,288].map(a=>'<ellipse cx="0" cy="-6.5" rx="4.2" ry="6" fill="#f9a8d4" stroke="#ec4899" stroke-width="1" transform="rotate('+a+')"/>').join('')+
      '<circle r="3.4" fill="#fde047" stroke="#eab308" stroke-width="1"/></g>';
  }

  /* Season wheel: 12 month slices in calendar order, coloured by season, December at the top. */
  function wheelSVG(o){
    o=o||{};
    const C=170, R0=62, R1=118, R2=160;
    const pt=(r,a)=>{ const t=(a-90)*Math.PI/180; return [C+r*Math.cos(t), C+r*Math.sin(t)]; };
    const f=v=>Math.round(v*10)/10;
    let s='<svg viewBox="0 0 340 340" class="cw-wheel" role="img" aria-label="Australian seasons wheel">';
    for(let k=0;k<12;k++){
      const m=(k+11)%12;
      const a0=k*30, a1=a0+30, se=seasonOf(m), col=SC[se];
      const p0=pt(R2,a0), p1=pt(R2,a1), p2=pt(R1,a1), p3=pt(R1,a0);
      const lit = o.hlMonth===m;
      s+='<path d="M'+f(p0[0])+','+f(p0[1])+' A'+R2+','+R2+' 0 0 1 '+f(p1[0])+','+f(p1[1])+' L'+f(p2[0])+','+f(p2[1])+' A'+R1+','+R1+' 0 0 0 '+f(p3[0])+','+f(p3[1])+' Z" fill="'+(lit?'#fde047':col.bg)+'" stroke="#ffffff" stroke-width="2"/>';
      const lp=pt((R1+R2)/2, a0+15);
      s+='<text x="'+f(lp[0])+'" y="'+f(lp[1]+5)+'" text-anchor="middle" font-size="15" font-weight="'+(lit?'800':'700')+'" fill="'+col.ink+'">'+MS[m]+'</text>';
    }
    SEASON_NAMES.forEach((se,j)=>{
      const a0=j*90, a1=a0+90, col=SC[se];
      const p0=pt(R1,a0), p1=pt(R1,a1), p2=pt(R0,a1), p3=pt(R0,a0);
      const lit = o.hlSeason===se;
      s+='<path d="M'+f(p0[0])+','+f(p0[1])+' A'+R1+','+R1+' 0 0 1 '+f(p1[0])+','+f(p1[1])+' L'+f(p2[0])+','+f(p2[1])+' A'+R0+','+R0+' 0 0 0 '+f(p3[0])+','+f(p3[1])+' Z" fill="'+col.edge+'" fill-opacity="'+(lit?'0.55':'0.22')+'" stroke="#ffffff" stroke-width="2"/>';
      const mid=a0+45, ip=pt(97, mid-15), tp=pt(97, mid+18);
      s+=icon(se, f(ip[0]), f(ip[1]), 0.95);
      s+='<text x="'+f(tp[0])+'" y="'+f(tp[1])+'" text-anchor="middle" font-size="13" font-weight="800" fill="'+col.ink+'">'+se+'</text>';
    });
    s+='<circle cx="'+C+'" cy="'+C+'" r="'+(R0-2)+'" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>';
    s+='<text x="'+C+'" y="'+(C-4)+'" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">Australian</text>';
    s+='<text x="'+C+'" y="'+(C+13)+'" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">seasons</text>';
    s+='</svg>';
    return s;
  }

  function monthStrip(o){
    o=o||{};
    let h='<div class="cw-months'+(o.tap?' tap':'')+'">';
    MONTHS.forEach((m,i)=>{
      const se=seasonOf(i);
      const isDone=!!(o.done && o.done.indexOf(i)>=0);
      let cls='cw-m s-'+se.toLowerCase();
      if(o.hlMonth===i) cls+=' lit';
      if(isDone) cls+=' done';
      if(o.next===i) cls+=' next';
      const tag=o.tap?'button':'div';
      h+='<'+tag+(o.tap?' type="button"':'')+' class="'+cls+'"'+(o.tap?' data-cw-month="'+i+'"':'')+'>'+
        '<span class="cw-m-num">'+(i+1)+'</span><span class="cw-m-name">'+MS[i]+'</span>'+
        (isDone?'<span class="cw-m-tick">✓</span>':'')+
        '</'+tag+'>';
    });
    return h+'</div>';
  }

  function daysStrip(o){
    o=o||{};
    let h='<div class="cw-days'+(o.tap?' tap':'')+'">';
    DAYS.forEach((d,i)=>{
      const isDone=!!(o.done && o.done.indexOf(i)>=0);
      let cls='cw-d'+(i>=5?' wknd':'');
      if(o.hlDay===i || o.hlDay2===i) cls+=' lit';
      if(isDone) cls+=' done';
      if(o.next===i) cls+=' next';
      const tag=o.tap?'button':'div';
      h+='<'+tag+(o.tap?' type="button"':'')+' class="'+cls+'"'+(o.tap?' data-cw-day="'+i+'"':'')+'>'+
        '<span class="cw-d-name">'+DS[i]+'</span>'+(i===5?'<span class="cw-d-wk">weekend</span>':'')+
        (isDone?'<span class="cw-m-tick">✓</span>':'')+
        '</'+tag+'>';
    });
    return h+'</div>';
  }

  /* Knuckle trick: 4 knuckles and 3 dips.
     Knuckles (31): Jan, Mar, May, Jul, Aug, Oct, Dec. Dips (30): Apr, Jun, Sep, Nov. February is special. */
  function knuckleSVG(o){
    o=o||{};
    const cols=[
      {x:62, kind:'k', m:[0,7]},
      {x:106, kind:'d', m:[1]},
      {x:150, kind:'k', m:[2,9]},
      {x:194, kind:'d', m:[3,10]},
      {x:238, kind:'k', m:[4,11]},
      {x:282, kind:'d', m:[5,8]},
      {x:326, kind:'k', m:[6]}
    ];
    let s='<svg viewBox="0 0 388 196" class="cw-knuck" role="img" aria-label="Knuckle trick">';
    s+='<path d="M34,80 Q34,44 62,44 Q80,44 84,58 Q90,42 106,46 Q122,42 128,58 Q134,42 150,44 Q166,42 172,58 Q178,42 194,46 Q210,42 216,58 Q222,42 238,44 Q254,42 260,58 Q266,42 282,46 Q298,42 304,58 Q310,44 326,44 Q354,44 354,80 L354,150 Q354,186 318,186 L70,186 Q34,186 34,150 Z" fill="#fde7d3" stroke="#e2b48f" stroke-width="2.5"/>';
    s+='<path d="M106,66 L106,104 M194,66 L194,104 M282,66 L282,104" stroke="#e2b48f" stroke-width="2" stroke-linecap="round"/>';
    cols.forEach(c=>{
      const k=c.kind==='k', y=k?50:84;
      c.m.forEach((m,j)=>{
        const yy=y + j*30, lit=o.hlMonth===m, feb=m===1;
        const fill=lit?'#fde047':(feb?'#f3e8ff':(k?'#fff7ed':'#eff6ff'));
        const stroke=lit?'#ca8a04':(feb?'#a855f7':(k?'#f59e0b':'#60a5fa'));
        const ink=feb?'#6b21a8':(k?'#92400e':'#1e40af');
        s+='<circle cx="'+c.x+'" cy="'+yy+'" r="'+(k?19:16)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+(lit?'3.5':'2.5')+'"'+(feb?' stroke-dasharray="5 3"':'')+'/>';
        s+='<text x="'+c.x+'" y="'+(yy+5)+'" text-anchor="middle" font-size="13" font-weight="800" fill="'+ink+'">'+MS[m]+'</text>';
      });
    });
    s+='</svg>';
    const key='<div class="cw-kkey"><span class="k31">Knuckle = 31 days</span><span class="k30">Dip = 30 days</span><span class="kfeb">February: 28, or 29 in a leap year</span></div>';
    return '<div class="cw-kwrap">'+s+key+'</div>';
  }

  function picture(kind, o){
    if(kind==='wheel') return wheelSVG(o);
    if(kind==='months') return monthStrip(o);
    if(kind==='days') return daysStrip(o);
    return knuckleSVG(o);
  }

  /* ---------- DOM ---------- */
  function ensure(){
    let sec=document.getElementById('calWarm');
    if(sec) return sec;
    sec=document.createElement('section');
    sec.id='calWarm';
    sec.className='hidden';
    sec.innerHTML='<div class="card" id="calWarmCard"></div>';
    const home=document.getElementById('home');
    if(home&&home.parentNode) home.parentNode.insertBefore(sec, home); else document.body.appendChild(sec);
    if(!document.getElementById('calWarmCss')){
      const st=document.createElement('style');
      st.id='calWarmCss';
      st.textContent=[
'#calWarm{max-width:680px;margin:12px auto}',
'#calWarm .cw{text-align:center;padding:4px 4px 2px}',
'#calWarm .cw-kicker{color:var(--rf-muted,#5b6472);font-size:.95rem;margin:0 0 6px}',
'#calWarm .cw-kicker b{color:var(--rf-ink,#1d2330);font-weight:700}',
'#calWarm .cw-q{font-size:1.6rem;font-weight:750;line-height:1.3;margin:6px 0 12px;color:var(--rf-ink,#1d2330)}',
'#calWarm .cw-title{font-size:1.45rem;font-weight:750;margin:2px 0 8px;color:var(--rf-ink,#1d2330)}',
'#calWarm .cw-choices{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:460px;margin:0 auto}',
'#calWarm .cw-choice{min-height:54px;font-size:1.15rem}',
'#calWarm .cw-ans{font-size:2.2rem;font-weight:700;min-height:2.6rem;margin:4px 0 8px}',
'#calWarm .cw-row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:10px}',
'#calWarm .cw-note{margin:10px auto 0;font-size:1.08rem;max-width:500px;line-height:1.4}',
'#calWarm .cw-note.bad{color:#9a3412}',
'#calWarm .cw-note.ok{color:#166534}',
'#calWarm .cw-tip{margin:8px auto 0;font-size:1.08rem;max-width:520px;line-height:1.4;color:var(--rf-ink,#1d2330)}',
'#calWarm .cw-tip.gentle{color:#1d4ed8;font-weight:650}',
'#calWarm .keypad{margin:6px auto 0}',
'#calWarm .cw-showme{background:#fff;border:1.5px solid #cbd5e1;border-radius:999px;color:#1d4ed8;font-weight:700;font-size:1rem;padding:6px 16px;cursor:pointer;margin:0 auto 10px}',
'#calWarm .cw-pic{margin:6px auto 8px;display:flex;justify-content:center}',
'#calWarm .cw-pic.hint{background:#f8fafc;border:1.5px dashed #cbd5e1;border-radius:16px;padding:8px;max-width:560px}',
'#calWarm .cw-wheel{width:100%;max-width:300px;height:auto;display:block}',
'#calWarm .cw-pic.small .cw-wheel{max-width:230px}',
'#calWarm .cw-knuck{width:100%;max-width:360px;height:auto;display:block}',
'#calWarm .cw-pic.small .cw-knuck{max-width:320px}',
'#calWarm .cw-kwrap{display:flex;flex-direction:column;align-items:center;gap:6px;width:100%}',
'#calWarm .cw-kkey{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;font-size:.92rem;font-weight:700}',
'#calWarm .cw-kkey span{border-radius:999px;padding:3px 10px}',
'#calWarm .cw-kkey .k31{background:#fff7ed;color:#92400e;border:1.5px solid #f59e0b}',
'#calWarm .cw-kkey .k30{background:#eff6ff;color:#1e40af;border:1.5px solid #60a5fa}',
'#calWarm .cw-kkey .kfeb{background:#f3e8ff;color:#6b21a8;border:1.5px dashed #a855f7}',
'#calWarm .cw-rhyme{margin:6px auto 0;font-size:1rem;color:#475569}',
'#calWarm .cw-months{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;width:100%;max-width:560px;margin:0 auto}',
'#calWarm .cw-m{position:relative;border-radius:12px;padding:8px 2px 6px;display:flex;flex-direction:column;align-items:center;border:2px solid transparent;font:inherit}',
'#calWarm .cw-months.tap .cw-m{cursor:pointer;min-height:58px}',
'#calWarm .cw-m.s-summer{background:#fef3c7;border-color:#fcd34d}',
'#calWarm .cw-m.s-autumn{background:#ffedd5;border-color:#fdba74}',
'#calWarm .cw-m.s-winter{background:#dbeafe;border-color:#93c5fd}',
'#calWarm .cw-m.s-spring{background:#dcfce7;border-color:#86efac}',
'#calWarm .cw-m-num{font-size:.78rem;font-weight:700;color:#64748b}',
'#calWarm .cw-m-name{font-size:1.02rem;font-weight:750;color:#1e293b}',
'#calWarm .cw-m.done{background:#22c55e;border-color:#16a34a}',
'#calWarm .cw-m.done .cw-m-name,#calWarm .cw-m.done .cw-m-num{color:#fff}',
'#calWarm .cw-m-tick{position:absolute;top:-7px;right:-5px;background:#fff;color:#16a34a;border-radius:50%;width:18px;height:18px;font-size:.8rem;line-height:18px;font-weight:800;box-shadow:0 1px 2px rgba(0,0,0,.15)}',
'#calWarm .cw-m.lit,#calWarm .cw-d.lit{background:#fde047;border-color:#ca8a04;box-shadow:0 0 0 3px #fef08a}',
'#calWarm .cw-m.lit .cw-m-name,#calWarm .cw-d.lit .cw-d-name{color:#713f12}',
'#calWarm .cw-m.next,#calWarm .cw-d.next{border-color:#2563eb;box-shadow:0 0 0 4px #bfdbfe;}',
'@keyframes cwPulse{from{transform:scale(1)}to{transform:scale(1.06)}}',
'#calWarm .cw-days{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;width:100%;max-width:560px;margin:0 auto}',
'#calWarm .cw-d{position:relative;border-radius:12px;padding:12px 2px;background:#f1f5f9;border:2px solid #cbd5e1;font:inherit;display:flex;flex-direction:column;align-items:center;min-height:56px;justify-content:center}',
'#calWarm .cw-days.tap .cw-d{cursor:pointer}',
'#calWarm .cw-d.wknd{background:#fdf2f8;border-color:#f9a8d4}',
'#calWarm .cw-d-name{font-size:1.02rem;font-weight:750;color:#1e293b}',
'#calWarm .cw-d-wk{font-size:.7rem;font-weight:700;color:#be185d}',
'#calWarm .cw-d.done{background:#22c55e;border-color:#16a34a}',
'#calWarm .cw-d.done .cw-d-name,#calWarm .cw-d.done .cw-d-wk{color:#fff}',
'#calWarm .btn[disabled]{opacity:.45;cursor:default}',
'@media (max-width:480px){#calWarm .cw-choices{grid-template-columns:1fr}#calWarm .cw-months{grid-template-columns:repeat(4,1fr)}#calWarm .cw-days{grid-template-columns:repeat(4,1fr)}}'
      ].join('\n');
      document.head.appendChild(st);
    }
    return sec;
  }

  function showOnly(){
    const ids=new Set(['bodyScanGate','home','play','results','review','medCard','calWarm']);
    document.querySelectorAll('main > section, body > section').forEach(s=>ids.add(s.id));
    ids.forEach(id=>{ const el=id&&document.getElementById(id); if(el) el.classList.toggle('hidden', id!=='calWarm'); });
    window.scrollTo(0,0);
  }

  let session=null;

  function start(done){
    const day=today();
    const store=load();
    if(!store.start) store.start=day;
    store.days=store.days||{};
    store.items=store.items||{};
    const d=store.days[day];
    if(d && d.done){ save(store); if(typeof done==='function') done(); return; }
    let queue, idx=0, initial, learn, learnIdx=0, level;
    if(d && Array.isArray(d.queue) && d.queue.length){
      queue=d.queue.slice(); idx=Math.min(d.idx||0, queue.length); initial=(d.initial||d.queue).slice();
      level=typeof d.level==='number'?d.level:teachLevel(store, day);
      learn=Array.isArray(d.learn)?d.learn.slice():buildLearn(store, day, level);
      learnIdx=typeof d.learnIdx==='number'?Math.min(d.learnIdx, learn.length):(idx>0?learn.length:0);
    } else {
      level=teachLevel(store, day);
      queue=pickQueue(store, day, level); initial=queue.slice();
      learn=buildLearn(store, day, level);
      store.days[day]={queue:queue.slice(), initial:initial.slice(), idx:0, done:false, firstTry:{}, total:initial.length, firstOk:0, pct:0,
        level:level, learn:learn.slice(), learnIdx:0};
    }
    save(store);
    session={day, store, queue, idx, initial, typed:'', phase:learnIdx<learn.length?'learn':'question', level, learn, learnIdx,
      tap:{months:[], days:[]}, gentle:'', showHint:false, note:'', noteKind:'', view:null, done};
    ensure();
    showOnly();
    render();
  }

  function cur(){ if(!session || session.idx>=session.queue.length) return null; return bank()[session.queue[session.idx]]||null; }
  function progress(){
    const total=session.initial.length;
    const left=new Set(session.queue.slice(session.idx)).size;
    return Math.max(0, total-left);
  }

  function render(){
    const card=document.getElementById('calWarmCard');
    if(!session || !card) return;
    if(session.phase==='learn'){ renderLearn(card); bindKeys(); return; }
    const q=cur();
    if(!q){ finish(); return; }
    if(session.phase==='question' && (!session.view || session.view.id!==q.id || session.view.idx!==session.idx)){
      const c=choicesFor(q);
      session.view={id:q.id, idx:session.idx, choices:c?c.choices:null, correct:c?c.correct:q.answer};
    }
    const v=session.view;
    let body='<div class="cw"><p class="cw-kicker"><b>Calendar warm-up</b> · '+progress()+' of '+session.initial.length+' done</p>'+
      '<div class="cw-q">'+esc(q.prompt)+'</div>';
    if(session.phase==='question'){
      body+='<div><button type="button" class="cw-showme" id="cwShowMe">'+(session.showHint?'Hide picture':'Show me')+'</button></div>';
      if(session.showHint) body+='<div class="cw-pic hint small" id="cwHintPic" data-pic="'+q.pic+'">'+picture(q.pic, {})+'</div>';
    } else if(session.phase==='explain'){
      body+='<div class="cw-pic small" id="cwWrongPic" data-pic="'+q.pic+'">'+picture(q.pic, {hlMonth:q.hlMonth, hlSeason:q.hlSeason, hlDay:q.hlDay, hlDay2:q.hlDay2})+'</div>';
    }
    if(q.mode==='choice'){
      if(session.phase==='question'){
        body+='<div class="cw-choices">'+v.choices.map(c=>'<button type="button" class="btn cw-choice" data-cw-choice="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</div>';
      }
    } else {
      body+='<div class="cw-ans" id="cwAns">'+(session.typed?esc(session.typed):'&nbsp;')+'</div>';
      if(session.phase==='question'){
        body+='<div class="keypad">'+[1,2,3,4,5,6,7,8,9,0].map(k=>'<button type="button" data-cw="'+k+'">'+k+'</button>').join('')+
          '<button type="button" data-cw="del" class="wide">⌫ Delete</button></div>'+
          '<div class="cw-row"><button class="btn green" type="button" id="cwCheck">Check</button></div>';
      }
    }
    if(session.note) body+='<p class="cw-note '+(session.noteKind||'')+'">'+esc(session.note)+'</p>';
    if(session.phase!=='question') body+='<div class="cw-row"><button class="btn green" type="button" id="cwNext">Next</button></div>';
    body+='</div>';
    card.innerHTML=body;

    const sm=document.getElementById('cwShowMe');
    if(sm) sm.onclick=()=>{ session.showHint=!session.showHint; render(); };
    card.querySelectorAll('[data-cw-choice]').forEach(b=>b.onclick=()=>check(b.getAttribute('data-cw-choice')));
    card.querySelectorAll('[data-cw]').forEach(b=>b.onclick=()=>{
      const k=b.getAttribute('data-cw');
      if(k==='del') session.typed=session.typed.slice(0,-1);
      else if(session.typed.length<2) session.typed+=k;
      const el=document.getElementById('cwAns'); if(el) el.textContent=session.typed||' ';
    });
    const chk=document.getElementById('cwCheck'); if(chk) chk.onclick=()=>check(session.typed);
    const nx=document.getElementById('cwNext'); if(nx) nx.onclick=advance;
    bindKeys();
  }

  function renderLearn(card){
    const s=session.learn[session.learnIdx];
    const n=session.learnIdx+1, total=session.learn.length;
    let title='', tip='', pic='', ready=true, gentle='';
    if(s==='season'){
      title='The four seasons';
      pic=wheelSVG({});
      tip='Each season has 3 months in a row. Christmas and the summer holidays are in summer.';
    } else if(s==='months'){
      title='Months in order';
      const done=session.tap.months;
      const fin=done.length>=12;
      ready=fin;
      pic=monthStrip({tap:true, done:done, next:session.gentle==='months'&&!fin?done.length:null});
      tip=fin?'You tapped all 12 months in order!':(session.gentle==='months'?'Almost! Tap '+MONTHS[done.length]+' next.':'Tap the months in order, from January to December.');
      gentle=session.gentle==='months'&&!fin?' gentle':'';
    } else if(s==='days'){
      title='Days of the week';
      const done=session.tap.days;
      const fin=done.length>=7;
      ready=fin;
      pic=daysStrip({tap:true, done:done, next:session.gentle==='days'&&!fin?done.length:null});
      tip=fin?'You tapped all 7 days in order!':(session.gentle==='days'?'Almost! Tap '+DAYS[done.length]+' next.':'Tap the days in order, from Monday to Sunday. Saturday and Sunday are the weekend.');
      gentle=session.gentle==='days'&&!fin?' gentle':'';
    } else {
      title='Days in each month';
      pic=knuckleSVG({});
      tip='Count along your knuckles. A knuckle means 31 days. A dip means 30 days. February is special: 28 days, or 29 in a leap year.';
    }
    let body='<div class="cw" data-learn="'+s+'"><p class="cw-kicker"><b>Calendar warm-up</b> · Learn'+(total>1?' '+n+' of '+total:'')+'</p>'+
      '<div class="cw-title">'+esc(title)+'</div>'+
      '<div class="cw-pic">'+pic+'</div>'+
      (s==='knuckle'?'<p class="cw-rhyme">30 days has September, April, June and November.</p>':'')+
      '<p class="cw-tip'+gentle+'" id="cwLearnTip">'+esc(tip)+'</p>'+
      '<div class="cw-row"><button class="btn green" type="button" id="cwLearnNext"'+(ready?'':' disabled')+'>Next</button></div></div>';
    card.innerHTML=body;

    card.querySelectorAll('[data-cw-month]').forEach(b=>b.onclick=()=>{
      const i=+b.getAttribute('data-cw-month'), done=session.tap.months;
      if(done.indexOf(i)>=0) return;
      if(i===done.length){ done.push(i); session.gentle=''; }
      else session.gentle='months';
      render();
    });
    card.querySelectorAll('[data-cw-day]').forEach(b=>b.onclick=()=>{
      const i=+b.getAttribute('data-cw-day'), done=session.tap.days;
      if(done.indexOf(i)>=0) return;
      if(i===done.length){ done.push(i); session.gentle=''; }
      else session.gentle='days';
      render();
    });
    const nb=document.getElementById('cwLearnNext');
    if(nb) nb.onclick=()=>{
      if(nb.disabled) return;
      session.learnIdx++; session.gentle='';
      const dd=session.store.days[session.day]; dd.learnIdx=session.learnIdx; save(session.store);
      if(session.learnIdx>=session.learn.length) session.phase='question';
      render();
    };
  }

  function bindKeys(){
    if(window._cwKeydownBound) return;
    window._cwKeydownBound=true;
    document.addEventListener('keydown', e=>{
      const cw=document.getElementById('calWarm');
      if(!cw || cw.classList.contains('hidden') || cw.offsetWidth===0) return;
      const ae=document.activeElement;
      if(ae && (ae.tagName==='INPUT' || ae.tagName==='TEXTAREA' || ae.isContentEditable)) return;
      if(e.ctrlKey||e.altKey||e.metaKey) return;
      const vis=el=>el && el.offsetWidth>0 && !el.disabled;
      const ln=document.getElementById('cwLearnNext');
      const ans=document.getElementById('cwAns'), chk=document.getElementById('cwCheck'), nx=document.getElementById('cwNext');
      const inputPhase=!!(ans && vis(chk));
      if(e.key==='Enter'){
        if(ln){ if(vis(ln)){ e.preventDefault(); ln.click(); } return; }
        if(vis(nx)){ e.preventDefault(); if(ae&&ae.blur) ae.blur(); nx.click(); }
        else if(inputPhase && session && session.typed){ e.preventDefault(); if(ae&&ae.blur) ae.blur(); chk.click(); }
        return;
      }
      if(!inputPhase) return;
      if(/^[0-9]$/.test(e.key)){
        e.preventDefault();
        if(session.typed.length<2) session.typed+=e.key;
        ans.textContent=session.typed||' ';
      } else if(e.key==='Backspace'){
        e.preventDefault();
        session.typed=session.typed.slice(0,-1);
        ans.textContent=session.typed||' ';
      }
    });
  }

  function check(val){
    const q=cur();
    if(!q || !session || session.phase!=='question') return;
    if(q.mode==='number' && !String(val||'').trim()) return;
    const v=session.view;
    let ok;
    if(q.mode==='number') ok=Number(val)===Number(q.answer);
    else if(q.answerAny) ok=q.answerAny.indexOf(String(val))>=0;
    else ok=String(val)===String(q.answer);

    const store=session.store, dd=store.days[session.day];
    dd.firstTry=dd.firstTry||{};
    if(!(q.id in dd.firstTry)){
      dd.firstTry[q.id]=ok;
      const it=store.items[q.id]=store.items[q.id]||{miss:0, ok:0, lastMiss:null};
      if(ok) it.ok=(it.ok||0)+1; else { it.miss=(it.miss||0)+1; it.lastMiss=session.day; }
      dd.firstOk=Object.keys(dd.firstTry).filter(k=>dd.firstTry[k]).length;
      dd.pct=Math.round(1000*dd.firstOk/(dd.total||session.initial.length))/10;
    }
    if(ok){
      session.note=q.mode==='choice' ? 'Yes! That\'s right.' : 'Yes! '+q.answer+' is right.';
      session.noteKind='ok'; session.phase='ok';
    } else {
      session.queue.push(q.id);
      dd.queue=session.queue.slice();
      const right=q.mode==='number' ? q.answer : (q.answerAny ? v.correct : q.answer);
      session.note='Not yet. '+(q.answerAny ? right+' is one. ' : '')+q.explain+' It will come back again.';
      session.noteKind='bad'; session.phase='explain';
      if(q.mode==='number') session.typed=String(val);
    }
    dd.idx=session.idx;
    save(store);
    render();
  }

  function advance(){
    if(!session) return;
    session.idx++;
    session.typed=''; session.note=''; session.noteKind=''; session.phase='question'; session.view=null; session.showHint=false;
    const dd=session.store.days[session.day];
    dd.idx=session.idx; dd.queue=session.queue.slice();
    save(session.store);
    render();
  }

  function finish(){
    const store=session.store, dd=store.days[session.day];
    dd.done=true; dd.idx=session.queue.length;
    dd.firstOk=Object.keys(dd.firstTry||{}).filter(k=>dd.firstTry[k]).length;
    dd.pct=Math.round(1000*dd.firstOk/(dd.total||1))/10;
    save(store);
    const card=document.getElementById('calWarmCard');
    showOnly();
    const all=dd.firstOk===dd.total;
    card.innerHTML='<div class="cw"><p class="cw-kicker">Calendar warm-up</p>'+
      '<p class="cw-q">'+(all?'Great work! All right first try. 🌟':'Well done! You got them all. 🌟')+'</p>'+
      '<div class="cw-row"><button class="btn green huge" type="button" id="cwGo">Start English</button></div></div>';
    const done=session.done;
    document.getElementById('cwGo').onclick=()=>{
      const cw=document.getElementById('calWarm'); if(cw) cw.classList.add('hidden');
      session=null;
      if(typeof done==='function') done();
    };
  }

  window.KidsHubCalWarm={
    shouldRun:function(){
      const day=today(), store=load();
      if(store.days && store.days[day] && store.days[day].done) return false;
      return scheduled(store, day);
    },
    doneToday:function(){
      const store=load(), day=today();
      return !!(store.days && store.days[day] && store.days[day].done);
    },
    start:start,
    status:function(){
      const day=today(), store=load();
      const c=completedDays(store);
      const perDay=c.map(k=>({date:k, total:store.days[k].total||0, firstOk:store.days[k].firstOk||0, pct:store.days[k].pct}));
      const mastered=isMastered(store);
      const n=store.start?dayNumber(store.start, day):0;
      return {
        start:store.start||null,
        dayNumber:n,
        daysDone:c.length,
        perDay:perDay,
        last3:perDay.slice(-3).map(p=>p.pct),
        mastered:mastered,
        stillNeeded:!store.start || n<=WINDOW_DAYS || !mastered,
        active:scheduled(store, day),
        teachLevel:teachLevel(store, day)
      };
    },
    current:function(){
      if(!session) return null;
      if(session.phase==='learn') return {phase:'learn', learn:session.learn[session.learnIdx], learnIdx:session.learnIdx, learnScreens:session.learn.slice(), level:session.level};
      const q=cur(); if(!q) return {phase:'finished'};
      const v=session.view||{};
      return {id:q.id, topic:q.topic, pic:q.pic, prompt:q.prompt, mode:q.mode,
        answer:q.mode==='number'?q.answer:(v.correct!=null?v.correct:q.answer),
        answerAny:q.answerAny||null,
        choices:v.choices?v.choices.slice():null, idx:session.idx, queueLength:session.queue.length, phase:session.phase, level:session.level};
    }
  };
})();
