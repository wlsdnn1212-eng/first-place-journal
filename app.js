(function(){
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const mmdd = w => w ? w.slice(5,7) + '.' + w.slice(8,10) : '';
  let DATA = null, CATS = [], BYKEY = {};

  const pageURL = k => location.origin + location.pathname + (k ? '#c=' + k : '');
  const genrankURL = k => 'https://www.genrank.com/ko-kr/c/' + encodeURIComponent(k);

  function gapPct(c){
    const t = c.timeline[c.timeline.length - 1];
    if (!t.s || !t.s2) return 99;
    return (t.s - t.s2) / t.s * 100;
  }
  function toast(msg){
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200);
  }

  function renderStats(){
    const d = DATA;
    const weeks = d.categories[0].weeks;
    $('#stats').innerHTML = `<b>${d.totalCategories}</b>개 자리 · <b>${weeks}</b>개 에디션(${mmdd(d.categories[0].firstWeek)}~${mmdd(d.edition)}) 동안 <b class="acc">${d.totalChanges}번</b> 주인 교체 · <b class="acc">${d.steadyCount}곳</b>(${Math.round(d.steadyCount / d.totalCategories * 100)}%)은 4주 내내 그대로`;
    $('#steadyCount').textContent = '(' + d.steadyCount + '곳)';
  }

  let BYKEY_LAST = [];

  function renderCard(key){
    const c = BYKEY[key] || CATS[0];
    const t = c.timeline[c.timeline.length - 1];
    const r = c.runner;
    const pct = gapPct(c);
    const diff = (r && t.s && t.s2) ? (t.s - t.s2) : null;
    const changedThisWeek = c.changes.length && c.changes[c.changes.length - 1].week === t.w;
    const reignLabel = (c.leader.streak >= c.weeks && !c.changes.length)
      ? `${c.leader.streak}주 내내 1위 (${mmdd(c.firstWeek)}~)`
      : `${c.leader.streak}주째 1위`;

    const tl = c.timeline.map((x, i) => {
      const prev = i ? c.timeline[i-1] : null;
      const changed = prev && prev.n !== x.n;
      return `<div class="tl ${changed ? 'changed' : 'same'}">
        <div class="w">${mmdd(x.w)}</div>
        <div class="n">${esc(x.n || '–')}</div>
        <div class="tag">${changed ? '새 주인 ↑' : (i === 0 ? '관측 시작' : '유지')}</div>
      </div>`;
    }).join('');

    const chg = c.changes.length
      ? `<ul class="changes">${c.changes.slice().reverse().map(x =>
          `<li><span class="d">${mmdd(x.week)} 에디션</span><span class="from">${esc(x.from)}</span><span class="arrow">→</span><span class="to">${esc(x.to)}</span></li>`).join('')}</ul>`
      : `<p class="score" style="margin:8px 0 0">관측한 ${c.weeks}개 에디션(${mmdd(c.firstWeek)}~) 동안 1위가 한 번도 바뀌지 않았습니다.</p>`;

    const w1 = 50, w2 = (r && t.s && t.s2) ? Math.max(4, Math.min(50, 50 * t.s2 / t.s)) : 0;

    $('#card').innerHTML = `
      <div class="crumb">
        ${c.parent ? `<span>${esc(c.parent)}</span><span class="sep">›</span>` : ''}
        <b>${esc(c.name)}</b>
        <span class="q">질문 ${c.questions} · 브랜드 ${c.brands.toLocaleString()}</span>
      </div>
      <div class="owner">
        <div>
          <div class="o-label">이 자리의 주인</div>
          <div class="o-name">${esc(c.leader.name)}</div>
          <div class="o-meta">
            <span class="badge reign">${esc(reignLabel)}</span>
            ${changedThisWeek ? '<span class="badge new">이번 주 새 주인</span>' : ''}
            <span class="score">GenRank 점수 ${esc(t.s)}</span>
          </div>
        </div>
        ${r ? `<div class="challenger">
          <div class="o-label">문을 두드리는 쪽 · 2위</div>
          <div class="who">${esc(r.name)}</div>
          <div class="sub">${r.streak}주 연속 2위 · 점수 ${esc(t.s2)}</div>
          <div class="sub">1위와 차이 <b>${diff == null ? '–' : diff.toFixed(1)}점 (${pct.toFixed(1)}%)</b>
            ${pct < 3 ? '<span class="badge gap">역전 임박</span>' : ''}</div>
        </div>` : ''}
      </div>
      ${r ? `<div class="gapbar" title="1위와 2위의 점수 비율"><i style="width:${w1}%"></i><i style="width:${w2}%"></i></div>
      <p class="score" style="margin:4px 0 0">위 막대 = 1위 점수(검정)와 2위 점수(빨강)의 비율 — 2위는 1위의 ${(t.s2 / t.s * 100).toFixed(1)}%</p>` : ''}
      <div class="tl-row"><h3>4개 에디션, 이 자리의 주인</h3><span class="score">에디션 기준일(일요일 시작 주)</span></div>
      <div class="timeline">${tl}</div>
      <div class="tl-row" style="margin-top:18px"><h3>주인이 바뀐 순간</h3></div>
      ${chg}
      <div class="cardfoot">
        <span><a href="${genrankURL(c.key)}" target="_blank" rel="noopener">GenRank.com에서 ‘${esc(c.name)}’ 전체 순위 보기 →</a>
          · <a href="c/${encodeURIComponent(c.key)}/">이 자리만 따로 연 페이지</a></span>
        <span>
          <a href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('GenRank.com 새 에디션 — ' + c.name + ' 1위 다시 보기')}&dates=20270103T000000Z/20270103T003000Z&details=${encodeURIComponent(pageURL(c.key))}" target="_blank" rel="noopener">다음 에디션(1/3) 때 이 자리 다시 보기 → 캘린더</a>
          <button class="btn" id="shareBtn" style="margin-left:10px">이 자리 공유하기</button>
        </span>
      </div>
      <p class="score" style="margin:12px 0 0">출처: GenRank.com · 한국어 지수 · 최신 에디션 ${esc(t.w)} (방법론 v7.3) · 데이터 조회 2026-12-30</p>`;

    $('#shareBtn').addEventListener('click', async () => {
      const txt = `${c.name} 자리의 주인은 ${c.leader.name}, ${c.leader.streak}주째 1위.` +
        (r ? ` 도전자 ${r.name}과 ${diff == null ? '' : diff.toFixed(1)}점(${pct.toFixed(1)}%) 차.` : '') +
        ` — 1위의 자리 (출처: GenRank.com)`;
      const url = pageURL(c.key);
      try {
        if (navigator.share) await navigator.share({ title: '1위의 자리', text: txt, url });
        else { await navigator.clipboard.writeText(txt + ' ' + url); toast('링크와 한 줄 소개를 복사했어요'); }
      } catch(e) { if (e && e.name !== 'AbortError') toast('공유를 열지 못했어요'); }
    });

    document.title = `${c.name} 1위는 ${c.leader.name} — 1위의 자리`;
    if (location.hash !== '#c=' + c.key) history.replaceState(null, '', '#c=' + c.key);
    document.querySelectorAll('.mini').forEach(b => b.classList.toggle('sel', b.dataset.key === c.key));
  }

  function renderLists(){
    const ed = DATA.edition;
    const newly = CATS.filter(c => c.changes.length && c.changes[c.changes.length-1].week === ed);
    BYKEY_LAST = newly.map(x => x);
    $('#newCount').textContent = '(' + newly.length + '곳)';
    $('#newGrid').innerHTML = newly
      .sort((a,b) => a.name.localeCompare(b.name,'ko'))
      .map(c => { const ch = c.changes[c.changes.length-1]; return `<button class="mini" data-key="${esc(c.key)}">
        <div class="k">${esc(c.parent || '')} · ${esc(c.name)}</div>
        <div class="v">${esc(ch.to)}</div>
        <div class="from">직전 1위 <b>${esc(ch.from)}</b></div></button>`; }).join('');

    const hot = CATS.slice().sort((a,b) => b.changes.length - a.changes.length || a.name.localeCompare(b.name,'ko')).slice(0, 9);
    $('#hotGrid').innerHTML = hot.map(c => `<button class="mini hot" data-key="${esc(c.key)}">
      <div class="k">${esc(c.parent || '')} · ${esc(c.name)}</div>
      <div class="v">${esc(c.leader.name)}</div>
      <div class="from">4개 에디션 중 <b>${c.changes.length}번</b> 주인 교체</div></button>`).join('');

    const close = CATS.filter(c => c.timeline[c.timeline.length-1].s2).map(c => [gapPct(c), c]).sort((a,b) => a[0]-b[0]).slice(0, 9);
    $('#closeGrid').innerHTML = close.map(([p,c]) => { const t = c.timeline[c.timeline.length-1]; return `<button class="mini" data-key="${esc(c.key)}">
      <div class="k">${esc(c.parent || '')} · ${esc(c.name)}</div>
      <div class="v">${esc(c.leader.name)}</div>
      <div class="from">2위 <b>${esc(t.n2)}</b> · 차이 <b>${p.toFixed(1)}%</b></div></button>`; }).join('');

    const steady = CATS.filter(c => !c.changes.length).sort((a,b) => a.name.localeCompare(b.name,'ko'));
    $('#steadyCloud').innerHTML = steady.map((c,i) => `<button class="chip ${i>=36 ? 'hidden' : ''}" data-key="${esc(c.key)}"><b>${esc(c.name)}</b> · ${esc(c.leader.name)}</button>`).join('')
      + (steady.length > 36 ? `<button class="chip" id="moreSteady">+ ${steady.length-36}곳 더 보기</button>` : '');
    const more = $('#moreSteady');
    if (more) more.addEventListener('click', () => { document.querySelectorAll('#steadyCloud .chip.hidden').forEach(e => e.classList.remove('hidden')); more.remove(); });

    document.querySelectorAll('.mini').forEach(b => b.addEventListener('click', () => select(b.dataset.key, true)));
    document.querySelectorAll('#steadyCloud .chip[data-key]').forEach(b => b.addEventListener('click', () => select(b.dataset.key, true)));
  }

  function select(key, scroll){
    if (!BYKEY[key]) return;
    renderCard(key);
    if (scroll) $('#card').scrollIntoView({ behavior:'smooth', block:'start' });
  }

  function initSearch(){
    const q = $('#q'), box = $('#sugg');
    function run(){
      const s = q.value.trim().toLowerCase();
      if (!s) { box.classList.remove('on'); return; }
      const hits = CATS.filter(c => c.name.toLowerCase().includes(s) || (c.parent||'').toLowerCase().includes(s) || c.key.includes(s) || c.leader.name.toLowerCase().includes(s)).slice(0, 12);
      if (!hits.length) { box.innerHTML = '<button disabled><span>그 이름의 자리가 없어요. “커피”, “빵”, “신용카드”처럼 적어 봐.</span></button>'; box.classList.add('on'); return; }
      box.innerHTML = hits.map(c => `<button data-key="${esc(c.key)}"><span><b>${esc(c.name)}</b>${c.parent ? ' <small>' + esc(c.parent) + '</small>' : ''}</span><small>1위 ${esc(c.leader.name)} · ${c.leader.streak}주째</small></button>`).join('');
      box.classList.add('on');
      box.querySelectorAll('button[data-key]').forEach(b => b.addEventListener('click', () => { box.classList.remove('on'); q.value = ''; select(b.dataset.key, true); }));
    }
    q.addEventListener('input', run);
    q.addEventListener('focus', run);
    q.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const f = box.querySelector('button[data-key]'); if (f) { box.classList.remove('on'); q.value=''; select(f.dataset.key, true); } }
      if (e.key === 'Escape') box.classList.remove('on');
    });
    document.addEventListener('click', e => { if (!e.target.closest('.searchbox')) box.classList.remove('on'); });

    const quickKeys = ['products-food-coffee','products-food-bread','services-financial-creditcards','software-ecommerce-shopping','services-fitness-gyms','content-tv-kdramas','places-accommodations','services-beauty-hair','products-food-beer','products-food-snacks','services-education-english','products-fashion-casual'];
    $('#quick').innerHTML = quickKeys.filter(k => BYKEY[k]).map(k => `<button class="chip" data-key="${esc(k)}">${esc(BYKEY[k].name)}</button>`).join('');
    document.querySelectorAll('#quick .chip').forEach(b => b.addEventListener('click', () => select(b.dataset.key, true)));
  }

  async function boot(){
    $('#card').innerHTML = '<p class="score" style="margin:0">GenRank.com 기록을 불러오는 중…</p>';
    let res;
    try { res = await fetch('data/journal.json'); } catch (e) { res = null; }
    if (!res || !res.ok) { $('#card').innerHTML = '<p style="margin:0">기록을 불러오지 못했어요. 잠시 뒤 <a href="">다시 열기</a>를 눌러 주세요. (출처: GenRank.com)</p>'; return; }
    DATA = await res.json();
    CATS = DATA.categories;
    BYKEY = Object.fromEntries(CATS.map(c => [c.key, c]));
    renderStats();
    renderLists();
    initSearch();
    const m = location.hash.match(/c=([^&]+)/);
    const start = (m && BYKEY[decodeURIComponent(m[1])]) ? decodeURIComponent(m[1]) : (BYKEY['products-food-coffee'] ? 'products-food-coffee' : CATS[0].key);
    renderCard(start);
    window.addEventListener('hashchange', () => { const h = location.hash.match(/c=([^&]+)/); if (h && BYKEY[decodeURIComponent(h[1])]) renderCard(decodeURIComponent(h[1])); });
  }
  boot().catch(e => { document.body.insertAdjacentHTML('beforeend', '<p style="padding:30px">데이터를 불러오지 못했어요: ' + esc(e.message) + '</p>'); });
})();
