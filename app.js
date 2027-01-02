/* 1위의 자리 v6 — 내 브랜드 레이더 · 1:1 맞대결 · 이번 주 자리 교체 통신
 * 정적 데이터만 읽는다: data/journal.json, data/brands.json, data/dispatch.json, data/meta.json
 * 개인정보(핀 목록·지난 방문 스냅샷)는 이 브라우저의 localStorage에만 저장한다.
 * 숫자를 보여 주는 곳마다 그 숫자가 나온 GenRank.com 카테고리(/ko-kr/c/{key})·브랜드(/ko-kr/e/{slug}) 페이지로 링크한다.
 */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mmdd = w => (w ? w.slice(5, 7) + '.' + w.slice(8, 10) : '');
  const pad = n => (n < 10 ? '0' : '') + n;
  const fmt = n => (typeof n !== 'number' ? '–' : (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, ''));
  const fmt1 = n => (typeof n !== 'number' ? '–' : n.toFixed(1));

  // ── GenRank.com 원문 링크 (숫자 옆에 항상 붙는 출처) ──
  function genrankCatUrl(key) { return 'https://www.genrank.com/ko-kr/c/' + encodeURIComponent(key); }
  function genrankBrandUrl(name) {
    const b = state.brands && state.brands[name];
    const slug = b && b.slug;
    return slug ? 'https://www.genrank.com/ko-kr/e/' + encodeURIComponent(slug) : null;
  }

  const K_WATCH = 'fp.v4.watch';
  const K_VISIT = 'fp.v4.visit';

  // ── 저장소 (사생활 보호 모드 등에서 막혀도 앱은 계속 동작) ──
  const storageOk = (function () {
    try { localStorage.setItem('fp.v4.test', '1'); localStorage.removeItem('fp.v4.test'); return true; }
    catch (e) { return false; }
  })();
  const store = {
    get(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  const state = {
    journal: null, brands: null, dispatch: null, meta: null,
    catByKey: {}, brandNames: [], watch: [], prevVisit: null, bootDiff: null,
    duel: { a: null, b: null, cat: null },
    loadErrors: {}
  };

  function AppError(kind, detail, status) { this.kind = kind; this.detail = detail; this.status = status; this.message = kind + ': ' + detail; }
  AppError.prototype = Object.create(Error.prototype);

  // ── 토스트 ──
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600);
  }

  // ── 데이터 불러오기 (response.ok 검사 · 8초 느린 응답 타임아웃 · 네트워크/파싱 오류 구분) ──
  const SLOW_MS = 8000;
  async function fetchJSON(url, label) {
    let res;
    const ctl = (typeof AbortController === 'function') ? new AbortController() : null;
    const tid = ctl ? setTimeout(() => ctl.abort(), SLOW_MS) : null;
    try { res = await fetch(url, ctl ? { cache: 'no-store', signal: ctl.signal } : { cache: 'no-store' }); }
    catch (err) {
      if (tid) clearTimeout(tid);
      if (err && err.name === 'AbortError') throw new AppError('slow', label, 0);
      throw new AppError(navigator.onLine === false ? 'offline' : 'network', label, 0);
    }
    if (tid) clearTimeout(tid);
    if (!res || !res.ok) throw new AppError('http', label + ' (HTTP ' + (res ? res.status : '?') + ')', res ? res.status : 0);
    try { return await res.json(); }
    catch (err) { throw new AppError('parse', label, res.status); }
  }

  function errPanel(title, body, buttons) {
    return '<div class="boot-error"><h2>' + esc(title) + '</h2><p>' + body + '</p>' +
      '<p>' + (buttons || '<button class="btn small" type="button" data-retry="1">다시 시도</button>') + '</p></div>';
  }

  function bootErrorHTML(err) {
    if (err.kind === 'offline') {
      return errPanel('지금 오프라인 상태예요',
        '인터넷에 연결되면 자동으로 다시 불러옵니다. 연결을 확인한 뒤 <b>다시 시도</b>를 눌러도 됩니다. (' + esc(err.detail) + ')');
    }
    if (err.kind === 'http') {
      return errPanel('데이터를 불러오지 못했어요',
        '서버가 응답하지 않았어요 (' + esc(err.detail) + '). 잠시 뒤 <b>다시 시도</b>를 눌러 주세요. 계속 안 되면 GitHub 저장소의 Actions 실행 기록에서 빌드 상태를 확인할 수 있습니다.',
        '<button class="btn small" type="button" data-retry="1">다시 시도</button> <a class="btn ghost small" href="https://github.com/wlsdnn1212-eng/first-place-journal/actions" target="_blank" rel="noopener">빌드 상태 보기</a>');
    }
    if (err.kind === 'slow') {
      return errPanel('응답이 느려요',
        '데이터 요청이 ' + (SLOW_MS / 1000) + '초 안에 오지 않아 기다리기를 멈췄어요 (' + esc(err.detail) + '). 연결이 느리거나 서버가 바쁜 상태입니다. 화면의 다른 부분은 그대로 쓸 수 있고, 아래 <b>다시 시도</b>로 다시 요청할 수 있습니다.');
    }
    if (err.kind === 'network') {
      return errPanel('데이터에 연결하지 못했어요',
        '인터넷은 켜져 있지만 데이터 파일(' + esc(err.detail) + ')을 받지 못했어요. 잠시 뒤 <b>다시 시도</b>를 눌러 주세요.');
    }
    if (err.kind === 'parse') {
      return errPanel('데이터가 깨져 있어요',
        '받은 데이터를 해석하지 못했어요 (' + esc(err.detail) + '). <b>다시 시도</b>해도 같으면 빌드가 덜 끝났을 수 있어요.',
        '<button class="btn small" type="button" data-retry="1">다시 시도</button>');
    }
    if (err.kind === 'empty') {
      return errPanel('데이터가 비어 있어요',
        '이번 에디션의 자리 기록이 비어 있어 화면을 그릴 수 없어요 (' + esc(err.detail) + '). 잠시 뒤 <b>다시 시도</b>해 주세요.');
    }
    return errPanel('알 수 없는 오류가 났어요', '잠시 뒤 <b>다시 시도</b>를 눌러 주세요. (' + esc(err.message || err) + ')');
  }

  // ── 스파크라인 (4주 점수 추이) ──
  function spark(vals, opts) {
    opts = opts || {};
    const w = opts.w || 128, h = opts.h || 28, padX = 5, padY = 4;
    if (!Array.isArray(vals) || vals.length < 2) return '<span class="spark-na">4주 추이 없음</span>';
    const nums = vals.filter(v => typeof v === 'number');
    if (nums.length < 2) return '<span class="spark-na">4주 추이 없음</span>';
    let min = Math.min.apply(null, nums), max = Math.max.apply(null, nums);
    if (max === min) { max = min + 1; min = min - 1; }
    const x = i => padX + i * (w - 2 * padX) / (vals.length - 1);
    const y = v => h - padY - ((v - min) / (max - min)) * (h - 2 * padY);
    const segs = []; let cur = [];
    const dots = [];
    vals.forEach((v, i) => {
      if (typeof v === 'number') { cur.push(x(i).toFixed(1) + ',' + y(v).toFixed(1)); dots.push([x(i).toFixed(1), y(v).toFixed(1), i]); }
      else if (cur.length) { segs.push(cur); cur = []; }
    });
    if (cur.length) segs.push(cur);
    let out = '<svg class="spark" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">';
    segs.forEach(seg => { if (seg.length > 1) out += '<polyline class="' + (opts.cls || '') + '" points="' + seg.join(' ') + '"/>'; });
    dots.forEach(d => {
      const last = d[2] === vals.length - 1;
      out += '<circle class="' + (opts.cls === 'b' ? '' : 'dot-a') + '" cx="' + d[0] + '" cy="' + d[1] + '" r="' + (last ? 2.4 : 1.6) + '"/>';
    });
    return out + '</svg>';
  }

  // 두 브랜드 4주 점수 추이를 같은 눈금에 겹쳐 그린다 (먹색 = A, 빨강 = B)
  function dualSpark(a, b, opts) {
    opts = opts || {};
    const w = opts.w || 220, h = opts.h || 36, padX = 6, padY = 5;
    const aa = Array.isArray(a) ? a : [], bb = Array.isArray(b) ? b : [];
    const all = aa.concat(bb).filter(v => typeof v === 'number');
    if (all.length < 2) return '<span class="spark-na">4주 추이 없음</span>';
    let min = Math.min.apply(null, all), max = Math.max.apply(null, all);
    if (max === min) { max = min + 1; min = min - 1; }
    const n = Math.max(aa.length, bb.length);
    const x = i => padX + i * (w - 2 * padX) / (n - 1);
    const y = v => h - padY - ((v - min) / (max - min)) * (h - 2 * padY);
    function line(vals, cls) {
      const segs = []; let cur = [];
      vals.forEach((v, i) => { if (typeof v === 'number') cur.push(x(i).toFixed(1) + ',' + y(v).toFixed(1)); else if (cur.length) { segs.push(cur); cur = []; } });
      if (cur.length) segs.push(cur);
      let out = '';
      segs.forEach(seg => { if (seg.length > 1) out += '<polyline class="' + cls + '" points="' + seg.join(' ') + '"/>'; });
      return out;
    }
    let out = '<svg class="spark" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">';
    out += line(aa, '') + line(bb, 'b');
    [aa, bb].forEach((vals, k) => {
      for (let i = vals.length - 1; i >= 0; i--) {
        if (typeof vals[i] === 'number') { out += '<circle class="' + (k ? '' : 'dot-a') + '" cx="' + x(i).toFixed(1) + '" cy="' + y(vals[i]).toFixed(1) + '" r="2.6"/>'; break; }
      }
    });
    return out + '</svg>';
  }

  // ── 발행 정보 막대 ──
  function renderIssuebar() {
    const m = state.meta, j = state.journal, d = state.dispatch;
    const parts = [];
    parts.push('<span>에디션 <b>' + esc(j.edition) + '</b></span>');
    if (d) parts.push('<span class="dot"></span><span>이번 주 교체 <b>' + d.newCount + '곳</b></span>');
    parts.push('<span class="dot"></span><span>자리 <b>' + j.totalCategories + '</b></span>');
    if (m) {
      parts.push('<span class="dot"></span><span title="build_pages.py가 실제 빌드한 시각">생성 <b>' + esc(m.generatedAtKst) + '</b></span>');
      parts.push('<span class="dot"></span><span title="이 데이터를 빌드한 커밋">빌드 커밋 <b>' + esc(m.buildCommit) + '</b></span>');
    } else {
      parts.push('<span class="dot"></span><span>생성 시각 정보 없음</span>');
    }
    parts.push('<a href="feed.xml">RSS 피드</a><a href="edition-checkin.ics">매주 일요일 체크인 .ics</a>');
    parts.push('<a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">출처 GenRank.com ↗</a>');
    parts.push('<span title="GitHub Actions .github/workflows/weekly-update.yml · cron 0 22 * * 0 = 월요일 07:00 KST">자동 갱신 월 07:00 KST</span>');
    $('#issuebar').innerHTML = parts.join(' ');
  }

  function renderHero() {
    const j = state.journal, d = state.dispatch;
    $('#herokicker').textContent = '이번 주 에디션 · ' + j.edition + ' · 방법론 v7';
    if (d && typeof d.newCount === 'number') {
      $('#heroline').innerHTML = '이번 주, ' + j.totalCategories + '개 자리 가운데 <em>' + d.newCount + '곳</em>의 주인이 바뀌었다.';
    }
  }

  // ───────────────────────── 지난 방문 이후 ─────────────────────────
  function kstNow() {
    // 브라우저 시간대와 관계없이 KST(UTC+9) 벽시계를 getUTC* 로 읽기 위한 Date
    return new Date(Date.now() + 540 * 60000);
  }
  function dday(dateStr) {
    const k = kstNow();
    const [y, m, d] = dateStr.split('-').map(Number);
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate())) / 86400000);
  }
  function makeSnapshot() {
    const leaders = {};
    state.journal.categories.forEach(c => { leaders[c.key] = c.leader.name; });
    const watchSnap = {};
    state.watch.forEach(name => {
      const b = state.brands && state.brands[name];
      if (!b) return;
      const m = {};
      b.cats.forEach(r => { m[r.categoryKey] = r.rank; });
      watchSnap[name] = m;
    });
    const k = kstNow();
    return {
      edition: state.journal.edition,
      seenAtKst: k.getUTCFullYear() + '-' + pad(k.getUTCMonth() + 1) + '-' + pad(k.getUTCDate()) + ' ' + pad(k.getUTCHours()) + ':' + pad(k.getUTCMinutes()),
      leaders: leaders, watch: watchSnap
    };
  }
  function computeDiff() {
    const prev = state.prevVisit;
    const ed = state.journal.edition;
    const out = { kind: 'first', changedCats: [], watchDiffs: [], prevEdition: prev && prev.edition };
    if (!prev || !prev.edition) return out;
    if (prev.edition === ed) { out.kind = 'same'; return out; }
    out.kind = 'new';
    state.journal.categories.forEach(c => {
      const old = prev.leaders && prev.leaders[c.key];
      if (old && old !== c.leader.name) out.changedCats.push({ key: c.key, name: c.name, from: old, to: c.leader.name });
    });
    state.watch.forEach(name => {
      const b = state.brands && state.brands[name];
      const oldMap = prev.watch && prev.watch[name];
      if (!b) return;
      if (!oldMap) { out.watchDiffs.push({ brand: name, text: '새로 핀한 브랜드', cls: 'flat' }); return; }
      const curMap = {};
      b.cats.forEach(r => { curMap[r.categoryKey] = r; });
      Object.keys(oldMap).forEach(k => {
        const cur = curMap[k];
        const oldRank = oldMap[k];
        if (!cur) {
          out.watchDiffs.push({ brand: name, key: k, text: (state.catByKey[k] ? state.catByKey[k].name : k) + ': 상위 10위 밖으로 밀려남 (지난 방문 ' + oldRank + '위)', cls: 'down' });
          return;
        }
        if (cur.rank !== oldRank) {
          const up = cur.rank < oldRank;
          let extra = '';
          if (cur.rank === 1) extra = ' — 1위 등극!';
          else if (oldRank === 1) extra = ' — 1위 자리를 내줌';
          out.watchDiffs.push({ brand: name, key: k, text: cur.category + ': ' + oldRank + '위 → ' + cur.rank + '위' + extra, cls: up ? 'up' : 'down' });
        }
      });
      Object.keys(curMap).forEach(k => {
        if (!(k in oldMap)) out.watchDiffs.push({ brand: name, key: k, text: curMap[k].category + ': 새로 ' + curMap[k].rank + '위로 진입', cls: 'flat' });
      });
    });
    return out;
  }

  function renderSince() {
    const box = $('#since');
    const m = state.meta || {};
    const ed = state.journal.edition;
    const next = m.nextEdition || (function () {
      const d = new Date(ed + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 7);
      return d.toISOString().slice(0, 10);
    })();
    const dd = dday(next);
    const when = next + ' (' + ['일', '월', '화', '수', '목', '금', '토'][new Date(next + 'T00:00:00Z').getUTCDay()] + ') 09:00 KST';
    const nextLabel = dd > 0 ? '다음 에디션 ' + when + ' · D-' + dd : (dd === 0 ? '오늘 ' + when + ' — 새 에디션이 올라왔을 수 있어요' : '다음 에디션 ' + when);
    const diff = state.bootDiff || { kind: 'first', changedCats: [], watchDiffs: [] };
    const links = '<div class="since-links"><a href="feed.xml">RSS 피드 구독</a><a href="edition-checkin.ics" download>매주 일요일 체크인 캘린더(.ics) 받기</a>' +
      '<button class="linkbtn" type="button" data-refresh="1">새 데이터 다시 불러오기</button></div>';
    let body = '';
    if (!storageOk) {
      body = '<p><b>이 브라우저에서는 저장(localStorage)이 막혀 있어요.</b> 핀 목록과 지난 방문 기록이 이번 방문에만 유지됩니다. 사생활 보호 모드를 끄거나 사이트 데이터 저장을 허용하면 다음 방문 때 변동을 알려 드릴 수 있어요.</p>' + links;
    } else if (diff.kind === 'new') {
      const lines = [];
      diff.watchDiffs.slice(0, 12).forEach(x => {
        lines.push('<li><span class="tag">' + esc(x.brand) + '</span><span class="' + x.cls + '">' + esc(x.text) + '</span>' +
          (x.key ? '<a class="srclink" href="' + genrankCatUrl(x.key) + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(state.catByKey[x.key] ? state.catByKey[x.key].name : x.key) + '’ 원문 ↗</a>' : '') + '</li>');
      });
      if (!diff.watchDiffs.length && state.watch.length) lines.push('<li>핀한 브랜드의 순위 변동은 없었어요.</li>');
      if (diff.changedCats.length) {
        const sample = diff.changedCats.slice(0, 5).map(c => '<a href="' + genrankCatUrl(c.key) + '" target="_blank" rel="noopener">' + esc(c.name) + '</a>: ' + esc(c.from) + ' → ' + esc(c.to)).join(' · ');
        lines.push('<li><span class="tag">전체</span><span>1위가 바뀐 자리 <b>' + diff.changedCats.length + '곳</b> — ' + sample + (diff.changedCats.length > 5 ? ' 외' : '') + ' <span class="wparent">(자리 이름을 누르면 GenRank.com 원문)</span></span></li>');
      }
      body = '<div class="since-head"><b>새 에디션 <span class="newbadge">' + esc(ed) + '</span> 이 반영됐어요</b>' +
        '<span class="next">' + esc(nextLabel) + '</span></div>' +
        '<p>지난 방문(' + esc(diff.prevEdition) + ' 에디션' + (state.prevVisit && state.prevVisit.seenAtKst ? ' · ' + esc(state.prevVisit.seenAtKst) + ' KST' : '') + ')과 비교했어요. ' +
        (state.watch.length ? '핀한 브랜드 <b>' + state.watch.length + '개</b>의 순위 변동부터 보여 드려요.' : '브랜드를 핀해 두면 다음 에디션부터 그 브랜드의 변동만 골라 알려 드려요.') + '</p>' +
        '<ul class="diffs">' + lines.join('') + '</ul>' + links;
    } else if (diff.kind === 'same') {
      body = '<div class="since-head"><b>최신 에디션(' + esc(ed) + ')을 보고 있어요</b><span class="next">' + esc(nextLabel) + '</span></div>' +
        '<p>지난 방문: ' + (state.prevVisit && state.prevVisit.seenAtKst ? esc(state.prevVisit.seenAtKst) + ' KST' : '기록됨') + '. 다음 에디션이 올라오면 이 자리에서 <b>그사이 1위가 바뀐 자리</b>와 <b>핀한 브랜드의 순위 변동</b>을 먼저 보여 드려요.</p>' + links;
    } else {
      body = '<div class="since-head"><b>첫 방문이에요</b><span class="next">' + esc(nextLabel) + '</span></div>' +
        '<p>핀한 브랜드는 이 브라우저에만 저장되고, 다음 에디션(' + esc(next) + ')이 오면 그사이 순위가 바뀐 자리와 관심 브랜드의 변동만 골라 먼저 보여 드려요. RSS로 받거나 캘린더에 넣어 두어도 됩니다.</p>' + links;
    }
    box.innerHTML = body;
  }

  // ───────────────────────── 브랜드 검색 공용 ─────────────────────────
  function searchBrands(q) {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const starts = [], has = [];
    for (let i = 0; i < state.brandNames.length; i++) {
      const n = state.brandNames[i], ln = n.toLowerCase();
      if (ln === s) starts.unshift(n);
      else if (ln.indexOf(s) === 0) starts.push(n);
      else if (ln.indexOf(s) > 0) has.push(n);
      if (starts.length > 40) break;
    }
    return starts.concat(has).slice(0, 10);
  }

  function suggHTML(hits, q) {
    if (!hits.length) {
      return '<div class="empty">‘<b>' + esc(q) + '</b>’ 브랜드는 이번 주 상위 10위 안에 없어요. 다른 철자로 찾아보거나, 예시 브랜드(스타벅스 · 숨고 · ChatGPT)로 시작해 보세요. ' +
        '<button class="linkbtn" type="button" data-clearsearch="1">검색 지우기</button></div>';
    }
    return hits.map(n => {
      const b = state.brands[n];
      return '<button type="button" role="option" data-pick="' + esc(n) + '"><span><b>' + esc(n) + '</b></span><small>' + b.count + '개 자리' + (b.firsts ? ' · 1위 ' + b.firsts + '곳' : '') + '</small></button>';
    }).join('');
  }

  function attachBrandSearch(input, sugg, onPick) {
    let hits = [];
    function close() { sugg.classList.remove('on'); input.setAttribute('aria-expanded', 'false'); }
    function open() {
      const q = input.value;
      if (!q.trim()) { close(); return; }
      hits = searchBrands(q);
      sugg.innerHTML = suggHTML(hits, q.trim());
      sugg.classList.add('on'); input.setAttribute('aria-expanded', 'true');
    }
    input.addEventListener('input', open);
    input.addEventListener('focus', open);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const first = sugg.querySelector('button[data-pick]');
        if (first) { input.value = first.dataset.pick; close(); onPick(first.dataset.pick); }
      } else if (e.key === 'Escape') { close(); }
    });
    sugg.addEventListener('click', e => {
      const pick = e.target.closest('button[data-pick]');
      if (pick) { input.value = pick.dataset.pick; close(); onPick(pick.dataset.pick); return; }
      if (e.target.closest('[data-clearsearch]')) { input.value = ''; close(); input.focus(); }
    });
    document.addEventListener('click', e => { if (!input.parentNode.contains(e.target)) close(); });
    return { close: close };
  }

  // ───────────────────────── 내 브랜드 레이더 ─────────────────────────
  function riskOrder(rec) {
    if (rec.rank === 1) {
      const p = rec.leadPct;
      if (p == null) return 9;
      if (p < 1) return 0;
      if (p < 3) return 1;
      if (p < 10) return 3;
      return 6;
    }
    const p = rec.behindPct;
    if (p == null) return 9;
    if (p < 3) return 2;
    if (p < 10) return 4;
    return 7;
  }

  function flagFor(rec) {
    if (rec.rank === 1) {
      const p = rec.leadPct;
      if (p == null) return { cls: 'muted', text: '비교 대상 없음' };
      if (p < 1) return { cls: 'danger', text: '역전 위험 높음' };
      if (p < 3) return { cls: 'warn', text: '아슬아슬' };
      if (p < 10) return { cls: 'muted', text: '관찰' };
      return { cls: 'ok', text: '단단한 1위' };
    }
    const p = rec.behindPct;
    if (p == null) return { cls: 'muted', text: '' };
    if (p < 3) return { cls: 'danger', text: '역전 임박' };
    if (p < 10) return { cls: 'warn', text: '추격권' };
    return { cls: 'muted', text: '거리 있음' };
  }

  function deltaHTML(rec) {
    if (rec.prevRank == null) return '<span class="wdelta new">이번 주 새 진입</span>';
    if (rec.deltaRank > 0) return '<span class="wdelta up">▲ ' + rec.deltaRank + '계단</span>';
    if (rec.deltaRank < 0) return '<span class="wdelta down">▼ ' + (-rec.deltaRank) + '계단</span>';
    return '<span class="wdelta flat">순위 유지</span>';
  }

  function statusText(rec) {
    const fl = flagFor(rec);
    let txt;
    if (rec.rank === 1) {
      txt = rec.aheadName && rec.leadScore != null
        ? '2위 <b>' + esc(rec.aheadName) + '</b>와 <b>' + fmt1(rec.leadScore) + '점(' + fmt1(rec.leadPct) + '%)</b> 차'
        : '이번 주 유일한 후보';
    } else {
      txt = rec.aheadName && rec.behindScore != null
        ? '앞선 <b>' + esc(rec.aheadName) + '</b>(' + (rec.rank - 1) + '위)와 <b>' + fmt1(rec.behindScore) + '점(' + fmt1(rec.behindPct) + '%)</b> 차'
        : '앞선 브랜드와 점수 차 정보 없음';
    }
    if (fl.text) txt += '<span class="wflag ' + fl.cls + '" title="역전 위험 판정">' + fl.text + '</span>';
    return txt;
  }

  function ranksText(rec) {
    if (!rec.ranks) return '';
    return rec.ranks.map(r => (r == null ? '–' : r + '위')).join(' → ');
  }

  function rowHTML(brand, rec, idx) {
    const rk = rec.rank === 1 ? '<span class="rankbadge r1">1위</span>' : '<span class="rankbadge rx">' + rec.rank + '위</span>';
    const gurl = genrankCatUrl(rec.categoryKey);
    const burl = genrankBrandUrl(brand);
    return '<div class="wrow">' +
      '<div class="wrow-top">' + rk +
      '<a class="wcat" href="' + gurl + '" target="_blank" rel="noopener" title="GenRank.com에서 ‘' + esc(rec.category) + '’ 전체 순위 보기">' + esc(rec.category) + ' <span class="ext">↗</span></a>' +
      (rec.parent ? '<span class="wparent">' + esc(rec.parent) + '</span>' : '') +
      '<span class="wscore">점수 ' + fmt(rec.score) + '</span>' + deltaHTML(rec) + '</div>' +
      '<div class="wrow-body">' + spark(rec.spark) +
      '<span class="wstatus">' + statusText(rec) + '</span></div>' +
      '<div class="wrow-links">' +
      '<span>최근 4주 순위 ' + ranksText(rec) + '</span>' +
      '<span class="srclabel">숫자가 나온 곳</span>' +
      '<a href="' + gurl + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(rec.category) + '’ 카테고리 순위 ↗</a>' +
      (burl ? '<a href="' + burl + '" target="_blank" rel="noopener">‘' + esc(brand) + '’ 브랜드 페이지 ↗</a>' : '') +
      '<a href="c/' + encodeURIComponent(rec.categoryKey) + '/">이 자리 페이지</a>' +
      (rec.aheadName ? '<button class="linkbtn" type="button" data-duel="' + esc(brand + '|' + rec.aheadName) + '">' + esc(brand) + ' vs ' + esc(rec.aheadName) + ' 맞대결 →</button>' : '') +
      '</div></div>';
  }

  // 결과를 보고 바로 이어서 할 일 — 지금(맞대결) → 오늘(공유) → 다음 에디션(체크인) → 근거(GenRank.com 원문)
  function nextStepsHTML(brand, b) {
    if (!b || !b.cats || !b.cats.length) return '';
    const rec = b.cats.slice().sort((x, y) => riskOrder(x) - riskOrder(y) || x.rank - y.rank)[0];
    const gurl = genrankCatUrl(rec.categoryKey);
    const burl = genrankBrandUrl(brand);
    const fl = flagFor(rec);
    const ahead = rec.aheadName;
    const gapTxt = rec.rank === 1
      ? (ahead ? '2위 ' + esc(ahead) + '와 ' + fmt1(rec.leadScore) + '점(' + fmt1(rec.leadPct) + '%) 차' : '이번 주 유일한 후보')
      : (ahead ? '바로 앞 ' + esc(ahead) + '와 ' + fmt1(rec.behindScore) + '점(' + fmt1(rec.behindPct) + '%) 차' : '앞선 브랜드 정보 없음');
    const urgency = fl.cls === 'danger' ? '지금' : (fl.cls === 'warn' ? '이번 주 안에' : '이번 주에');
    const li1 = '<li><span class="stepn">1</span><div><b>' + urgency + '</b> — ' + esc(rec.category) + ' ' + rec.rank + '위, ' + gapTxt + '. ' +
      (ahead && ahead !== brand ? '<button class="linkbtn" type="button" data-duel="' + esc(brand + '|' + ahead) + '">‘' + esc(ahead) + '’와 1:1 맞대결로 차이 확인 →</button>' : '') + '</div></li>';
    const li2 = '<li><span class="stepn">2</span><div><b>오늘 공유</b> — ' +
      '<button class="linkbtn" type="button" data-copy="' + esc(brand) + '">3줄 요약 복사</button> · ' +
      '<button class="linkbtn" type="button" data-sharebrand="' + esc(brand) + '">레이더 공유 링크 복사</button></div></li>';
    const li3 = '<li><span class="stepn">3</span><div><b>다음 에디션에 다시</b> — ' +
      '<a href="edition-checkin.ics" download>매주 일요일 09:00 체크인을 캘린더(.ics)에 넣기</a>. 그날 이 화면을 다시 열면 <b>지난 방문 이후</b>에서 바뀐 자리만 먼저 보여 줍니다.</div></li>';
    const li4 = '<li><span class="stepn">4</span><div><b>근거 확인</b> — ' +
      '<a href="' + gurl + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(rec.category) + '’ 카테고리 순위 ↗</a>' +
      (burl ? ' · <a href="' + burl + '" target="_blank" rel="noopener">‘' + esc(brand) + '’ 브랜드 페이지 ↗</a>' : '') + '</div></li>';
    return '<div class="wsteps" aria-label="이 결과를 보고 할 일"><p class="wsteps-h">이 결과를 보고 할 일</p><ol>' + li1 + li2 + li3 + li4 + '</ol></div>';
  }

  function renderWatchlist() {
    const box = $('#watchlist');
    const note = $('#radarnote');
    if (!state.brands) {
      box.innerHTML = '<div class="boot-error"><h2>브랜드 색인을 불러오지 못했어요</h2><p>레이더에 필요한 브랜드 데이터(brands.json)를 읽지 못했습니다. 나머지 기능(이번 주 통신·자리 색인)은 그대로 쓸 수 있어요.</p><p><button class="btn small" type="button" data-retry="1">다시 시도</button></p></div>';
      if (note) note.hidden = true;
      return;
    }
    const preview = !state.watch.length;
    const previewNames = preview ? ((state.dispatch && state.dispatch.previewBrands) || []).filter(n => state.brands[n]) : [];
    if (preview) {
      if (note) {
        note.hidden = false;
        note.className = 'notice info';
        note.innerHTML = '<b>아직 핀한 브랜드가 없어, 이번 주 대표 브랜드 ' + previewNames.length + '곳의 실제 결과를 먼저 보여 드립니다</b> (' + previewNames.map(esc).join(' · ') + '). 위 검색창에서 내 브랜드를 검색해 핀하면 내 브랜드 카드로 바뀝니다.';
      }
      box.innerHTML = previewNames.map(name => {
        const b = state.brands[name];
        if (!b) return '';
        const shown = Math.min(b.cats.length, 4);
        const burl = genrankBrandUrl(name);
        return '<article class="wcard preview" data-brand="' + esc(name) + '">' +
          '<header class="whead"><div><h3>' + esc(name) + '</h3><p class="wmeta">이번 주 대표 · 상위 10위 안 자리 ' + b.count + '곳' + (b.firsts ? ' · 그중 1위 ' + b.firsts + '곳' : '') +
          (burl ? ' · <a href="' + burl + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(name) + '’ 브랜드 페이지 ↗</a>' : '') + '</p></div>' +
          '<div class="wact"><button class="btn small" type="button" data-pin="' + esc(name) + '">＋ 내 레이더에 핀</button></div></header>' +
          nextStepsHTML(name, b) +
          b.cats.slice(0, shown).map(r => rowHTML(name, r)).join('') +
          (b.cats.length > 4 ? '<div class="wmore"><button class="linkbtn" type="button" data-pin="' + esc(name) + '">핀해서 나머지 ' + (b.cats.length - 4) + '개 자리까지 보기 →</button></div>' : '') +
          '</article>';
      }).join('') + '<p class="risks">역전 위험 판정: 1위는 2위와의 점수 차(1% 미만 = 높음 · 3% 미만 = 아슬아슬 · 10% 미만 = 관찰), 1위가 아니면 바로 앞 브랜드와의 점수 차(3% 미만 = 역전 임박 · 10% 미만 = 추격권)로 매깁니다. 최근 4주 순위는 2026-12-06 → 12-27 에디션 순서입니다.</p>';
      return;
    }
    if (note) { note.hidden = true; note.innerHTML = ''; }
    box.innerHTML = state.watch.map(name => {
      const b = state.brands[name];
      if (!b) return '';
      const shown = state.watchExpanded && state.watchExpanded[name] ? b.cats.length : Math.min(b.cats.length, 4);
      const burl = genrankBrandUrl(name);
      return '<article class="wcard" data-brand="' + esc(name) + '">' +
        '<header class="whead"><div><h3>' + esc(name) + '</h3><p class="wmeta">상위 10위 안 자리 ' + b.count + '곳' + (b.firsts ? ' · 그중 1위 ' + b.firsts + '곳' : '') +
        (burl ? ' · <a href="' + burl + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(name) + '’ 브랜드 페이지 ↗</a>' : '') + '</p></div>' +
        '<div class="wact"><button class="btn small" type="button" data-copy="' + esc(name) + '">3줄 요약 복사</button>' +
        '<button class="btn ghost small" type="button" data-sharebrand="' + esc(name) + '">공유 링크</button>' +
        '<button class="iconbtn" type="button" data-remove="' + esc(name) + '" aria-label="' + esc(name) + ' 핀 해제">핀 해제 ×</button></div></header>' +
        nextStepsHTML(name, b) +
        b.cats.slice(0, shown).map(r => rowHTML(name, r)).join('') +
        (b.cats.length > 4 ? '<div class="wmore"><button class="linkbtn" type="button" data-togglebrand="' + esc(name) + '">' +
          (shown < b.cats.length ? '나머지 ' + (b.cats.length - 4) + '개 자리 더 보기 ▾' : '접기 ▴') + '</button></div>' : '') +
        '</article>';
    }).join('') + '<p class="risks">역전 위험 판정: 1위는 2위와의 점수 차(1% 미만 = 높음 · 3% 미만 = 아슬아슬 · 10% 미만 = 관찰), 1위가 아니면 바로 앞 브랜드와의 점수 차(3% 미만 = 역전 임박 · 10% 미만 = 추격권)로 매깁니다. 최근 4주 순위는 2026-12-06 → 12-27 에디션 순서입니다.</p>';
  }

  function summaryText(name) {
    const b = state.brands && state.brands[name];
    if (!b) return '';
    const ed = state.journal.edition;
    const lines = ['[' + name + '] GenRank.com AI 추천 순위 — ' + ed + ' 에디션 (1위의 자리 레이더)'];
    b.cats.slice(0, 3).forEach(r => {
      const fl = flagFor(r);
      let s = '• ' + r.category + ': ' + r.rank + '위 · ' + fmt(r.score) + '점';
      if (r.rank === 1 && r.aheadName) s += ' · 2위 ' + r.aheadName + '와 ' + fmt1(r.leadScore) + '점(' + fmt1(r.leadPct) + '%) 차';
      else if (r.aheadName) s += ' · 앞선 ' + r.aheadName + '와 ' + fmt1(r.behindScore) + '점(' + fmt1(r.behindPct) + '%) 차';
      if (fl.text) s += ' — ' + fl.text;
      s += ' | 최근 4주 ' + (r.ranks || []).map(x => x == null ? '–' : x + '위').join('→');
      lines.push(s);
    });
    if (b.cats.length > 3) lines.push('• 그 외 상위 10위 안 자리 ' + (b.cats.length - 3) + '곳');
    b.cats.slice(0, 3).forEach(r => lines.push('  근거: GenRank.com ‘' + r.category + '’ → ' + genrankCatUrl(r.categoryKey)));
    lines.push('출처: GenRank.com — https://wlsdnn1212-eng.github.io/first-place-journal/');
    return lines.join('\n');
  }

  async function copyText(text, okMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); toast(okMsg); return true; }
      throw new Error('clipboard unavailable');
    } catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy'); ta.remove();
        if (ok) { toast(okMsg); return true; }
      } catch (e2) { /* 아래 대화상자로 안내 */ }
      openCopyDialog(text);
      return false;
    }
  }
  function openCopyDialog(text) {
    const dlg = $('#copydlg');
    if (!dlg || typeof dlg.showModal !== 'function') { toast('복사가 막혀 있어요. 요약을 직접 선택해 복사해 주세요.'); return; }
    const ta = $('#copytext');
    ta.value = text;
    try { dlg.showModal(); ta.focus(); ta.select(); }
    catch (e) { toast('복사 창을 열지 못했어요.'); }
  }

  function addWatch(name, silent) {
    if (!state.brands || !state.brands[name]) { toast('그 브랜드는 이번 주 상위 10위 안에 없어요.'); return false; }
    if (state.watch.indexOf(name) >= 0) { if (!silent) toast('이미 핀한 브랜드예요.'); return false; }
    if (state.watch.length >= 12) { toast('핀은 12개까지 둘 수 있어요. 하나를 해제한 뒤 추가해 주세요.'); return false; }
    state.watch.push(name);
    store.set(K_WATCH, state.watch);
    if (!silent) toast('‘' + name + '’를 레이더에 핀했어요.');
    return true;
  }
  function removeWatch(name) {
    state.watch = state.watch.filter(n => n !== name);
    store.set(K_WATCH, state.watch);
    renderWatchlist();
    refreshSnapshot();
    toast('‘' + name + '’ 핀을 해제했어요.');
  }
  function refreshSnapshot() {
    if (!storageOk || !state.journal) return;
    store.set(K_VISIT, makeSnapshot());
  }

  function showWatchNotice(html, isErr) {
    const n = $('#watchnotice');
    if (!html) { n.hidden = true; n.innerHTML = ''; return; }
    n.className = 'notice' + (isErr ? ' err' : '');
    n.innerHTML = html; n.hidden = false;
  }

  // ───────────────────────── 1:1 맞대결 ─────────────────────────
  function findShared(a, b) {
    const A = state.brands[a], B = state.brands[b];
    if (!A || !B) return [];
    return A.cats.filter(x => B.cats.some(y => y.categoryKey === x.categoryKey))
      .map(x => ({ a: x, b: B.cats.filter(y => y.categoryKey === x.categoryKey)[0] }));
  }

  function duelError(title, msg, extra) {
    return '<div class="boot-error"><h2>' + esc(title) + '</h2><p>' + msg + '</p>' + (extra || '<p class="hint">위에서 다른 브랜드를 골라 보세요.</p>') + '</div>';
  }

  function renderDuel() {
    const box = $('#duelcard');
    const { a, b } = state.duel;
    if (!a || !b) {
      box.innerHTML = '<p class="placeholder">두 브랜드를 고르면 같은 자리에서의 점수 차와 4주 추이를 여기에 보여 드립니다. 위 예시 버튼으로도 바로 열 수 있어요.</p>';
      return;
    }
    if (!state.brands) {
      box.innerHTML = duelError('브랜드 색인을 불러오지 못했어요', '맞대결에 필요한 brands.json을 읽지 못했습니다.', '<p><button class="btn small" type="button" data-retry="1">다시 시도</button></p>');
      return;
    }
    const miss = !state.brands[a] ? a : (!state.brands[b] ? b : null);
    if (miss) {
      const near = searchBrands(miss).slice(0, 3);
      box.innerHTML = duelError('‘' + miss + '’ 브랜드를 상위 10위 안에서 찾지 못했어요',
        '이번 주 에디션에서 그 이름은 어떤 자리의 10위 안에도 없습니다. 철자를 확인하거나 비슷한 브랜드를 골라 보세요.' + (near.length ? ' 혹시 ' + near.map(n => '<button class="linkbtn" type="button" data-pickduel="' + esc(n) + '">' + esc(n) + '</button>').join(', ') + '?' : ''));
      return;
    }
    if (a === b) {
      box.innerHTML = duelError('같은 브랜드끼리는 겨룰 수 없어요', '왼쪽과 오른쪽에 서로 다른 두 브랜드를 골라 주세요.');
      return;
    }
    const shared = findShared(a, b);
    if (!shared.length) {
      box.innerHTML = duelError('두 브랜드가 같은 자리에서 만난 적이 없어요',
        '‘' + esc(a) + '’와 ‘' + esc(b) + '’는 이번 주 상위 10위 안에서 겹치는 자리가 없습니다. 두 브랜드가 함께 오른 자리의 브랜드를 상대로 골라 보세요.');
      return;
    }
    let idx = 0;
    if (state.duel.cat) {
      const k = shared.findIndex(s => s.a.categoryKey === state.duel.cat);
      if (k >= 0) idx = k;
    }
    const pair = shared[idx];
    const ra = pair.a, rb = pair.b;
    const lead = ra.score >= rb.score ? 'a' : 'b';
    const diff = Math.abs(ra.score - rb.score);
    const pct = (diff / Math.max(ra.score, rb.score)) * 100;
    const nameA = a, nameB = b, scoreA = ra.score, scoreB = rb.score;

    // 지난주 비교
    const prevA = ra.spark && ra.spark.length >= 2 ? ra.spark[ra.spark.length - 2] : null;
    const prevB = rb.spark && rb.spark.length >= 2 ? rb.spark[rb.spark.length - 2] : null;
    let prevLine = '';
    if (typeof prevA === 'number' && typeof prevB === 'number') {
      const pw = prevA >= prevB ? nameA : nameB;
      const pg = Math.abs(prevA - prevB);
      prevLine = '지난주에는 <b>' + esc(pw) + '</b>가 ' + fmt1(pg) + '점 앞서 있었다(' + esc(nameA) + ' ' + fmt(prevA) + ' vs ' + esc(nameB) + ' ' + fmt(prevB) + '). ';
      if ((prevA >= prevB) !== (scoreA >= scoreB)) prevLine += '이번 주 순서가 뒤집혔다.';
    }

    // 차이 확대 막대 (두 점수 범위에 맞춰 확대)
    const spread = Math.max(0.5, diff * 0.6);
    const lo = Math.min(scoreA, scoreB) - spread, hi = Math.max(scoreA, scoreB) + spread, span = hi - lo;
    const wa = Math.max(2, (scoreA - lo) / span * 600), wb = Math.max(2, (scoreB - lo) / span * 600);

    const tabs = shared.length > 1
      ? '<div class="dtabs">' + shared.map((s, i) => '<button type="button" class="chip' + (i === idx ? ' sel' : '') + '" data-duelcat="' + esc(s.a.categoryKey) + '">' + esc(s.a.category) + '</button>').join('') + '</div>'
      : '';
    const url = location.origin + location.pathname + '?watch=' + encodeURIComponent(nameA) + ',' + encodeURIComponent(nameB) + '&duel=1';
    const gurl = genrankCatUrl(ra.categoryKey);
    const bura = genrankBrandUrl(nameA), burb = genrankBrandUrl(nameB);

    box.innerHTML = (state.duel.example ? '<p class="d-note"><b>이번 주 예시 맞대결</b> — 이번 주 에디션의 실제 두 브랜드를 먼저 보여 드립니다. 위 입력칸에서 다른 두 브랜드로 바꾸면 그 조합으로 바로 다시 그립니다.</p>' : '') +
      '<div class="dcard">' +
      '<p class="dcat">' + (ra.parent ? esc(ra.parent) + ' › ' : '') + esc(ra.category) + ' · ' + esc(state.journal.edition) + ' 에디션</p>' +
      '<h3>' + esc(lead === 'a' ? nameA : nameB) + ' vs ' + esc(lead === 'a' ? nameB : nameA) + '</h3>' +
      '<div class="dside"><div><div class="who">' + (bura ? '<a href="' + bura + '" target="_blank" rel="noopener">' + esc(nameA) + '</a>' : esc(nameA)) + '</div><div class="pts">' + ra.rank + '위 · 점수 ' + fmt(scoreA) + '</div></div>' +
      '<div class="mid">이번 주<br>맞대결</div>' +
      '<div><div class="who right">' + (burb ? '<a href="' + burb + '" target="_blank" rel="noopener">' + esc(nameB) + '</a>' : esc(nameB)) + '</div><div class="pts">' + rb.rank + '위 · 점수 ' + fmt(scoreB) + '</div></div></div>' +
      '<svg class="tug" viewBox="0 0 600 44" role="img" aria-label="' + esc(nameA + ' ' + fmt(scoreA) + '점, ' + nameB + ' ' + fmt(scoreB) + '점 차이 확대 막대') + '">' +
      '<rect class="track" x="0" y="2" width="600" height="16" rx="8"/><rect class="bar-a" x="0" y="2" width="' + wa.toFixed(1) + '" height="16" rx="8"/>' +
      '<rect class="track" x="0" y="26" width="600" height="16" rx="8"/><rect class="bar-b" x="0" y="26" width="' + wb.toFixed(1) + '" height="16" rx="8"/>' +
      '<text class="tugval" x="8" y="14">' + esc(nameA + ' ' + fmt(scoreA)) + '</text>' +
      '<text class="tugval" x="8" y="38">' + esc(nameB + ' ' + fmt(scoreB)) + '</text>' +
      '</svg>' +
      '<p class="dgap"><b>' + esc(lead === 'a' ? nameA : nameB) + '</b>가 <b>' + fmt1(diff) + '점(' + fmt1(pct) + '%)</b> 앞선다. ' + prevLine + '</p>' +
      '<div class="dmeta"><span>4주 점수 추이 ' + dualSpark(ra.spark, rb.spark) + ' <span class="wparent">먹색 = ' + esc(nameA) + ' · 빨강 = ' + esc(nameB) + '</span></span>' +
      '<span>4주 순위 ' + esc(nameA) + ' ' + ranksText(ra) + ' · ' + esc(nameB) + ' ' + ranksText(rb) + '</span></div>' +
      '<p class="legend">막대는 두 브랜드의 점수 범위에 맞춰 확대한 것입니다(왼쪽 시작 = ' + fmt1(lo) + '점). 위 = ' + esc(nameA) + ', 아래 = ' + esc(nameB) + '.</p>' +
      tabs +
      '<div class="dfoot"><button class="btn small" type="button" data-copyd="' + esc(nameA + '|' + nameB) + '">공유 링크 복사</button>' +
      '<button class="btn ghost small" type="button" data-pinboth="' + esc(nameA + '|' + nameB) + '">둘 다 레이더에 핀</button>' +
      '<a href="' + gurl + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(ra.category) + '’ 카테고리 순위 ↗</a>' +
      (bura ? '<a href="' + bura + '" target="_blank" rel="noopener">‘' + esc(nameA) + '’ 브랜드 페이지 ↗</a>' : '') +
      (burb ? '<a href="' + burb + '" target="_blank" rel="noopener">‘' + esc(nameB) + '’ 브랜드 페이지 ↗</a>' : '') +
      '<a href="c/' + encodeURIComponent(ra.categoryKey) + '/">이 자리 페이지</a></div>' +
      '<p class="legend">공유 링크: ' + esc(location.origin + location.pathname + '?watch=' + nameA + ',' + nameB + '&duel=1') + '</p></div>';
  }

  function openDuel(a, b) {
    state.duel = { a: a, b: b, cat: null, example: false };
    $('#duelA').value = a || ''; $('#duelB').value = b || '';
    renderDuel();
    const sec = $('#duel');
    if (sec && sec.scrollIntoView) { try { sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { sec.scrollIntoView(); } }
  }

  // ───────────────────────── 이번 주 자리 교체 통신 ─────────────────────────
  function renderDispatch() {
    const box = $('#stories');
    const d = state.dispatch;
    if (!d || !d.stories || !d.stories.length) {
      box.innerHTML = '<li class="story"><div class="sbody">이번 주 교체 통신을 불러오지 못했어요. <button class="linkbtn" type="button" data-retry="1">다시 시도</button></div></li>';
      $('#newsummary').textContent = '';
      return;
    }
    box.innerHTML = d.stories.map((s, i) => {
      const gurl = genrankCatUrl(s.catKey);
      const duel = (s.duel || []).filter(Boolean).join('|');
      const brandLinks = (s.duel || []).filter(Boolean).map(nm => {
        const u = genrankBrandUrl(nm);
        return u ? '<a href="' + u + '" target="_blank" rel="noopener">‘' + esc(nm) + '’ 브랜드 페이지 ↗</a>' : '';
      }).filter(Boolean).join(' ');
      return '<li class="story"><span class="sno">' + (i + 1) + '</span><div>' +
        '<p class="kicker">' + esc(s.kicker) + (s.parent ? ' · ' + esc(s.parent) + ' › ' + esc(s.catName) : '') + '</p>' +
        '<h3 class="shead">' + esc(s.title) + '</h3>' +
        '<p class="sbody">' + esc(s.body) + '</p>' +
        '<p class="sfoot"><button class="linkbtn" type="button" data-cat="' + esc(s.catKey) + '">이 자리 카드 보기</button>' +
        (duel ? '<button class="linkbtn" type="button" data-duel="' + esc(duel) + '">1:1 맞대결로 보기</button>' : '') +
        '<span class="srclabel">숫자가 나온 곳</span>' +
        '<a href="' + gurl + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(s.catName) + '’ 카테고리 순위 ↗</a>' +
        brandLinks +
        '<a href="c/' + encodeURIComponent(s.catKey) + '/">자리 페이지</a></p></div></li>';
    }).join('');
    $('#newsummary').textContent = '(' + d.newCount + '곳)';
    $('#newlist').innerHTML = d.newThisWeek.map(x =>
      '<span class="newitem"><button type="button" class="chip" data-cat="' + esc(x.key) + '"><b>' + esc(x.to) + '</b> ← ' + esc(x.from) + ' · ' + esc(x.name) + '</button>' +
      '<a class="newlink" href="' + genrankCatUrl(x.key) + '" target="_blank" rel="noopener" title="GenRank.com ‘' + esc(x.name) + '’ 카테고리 순위">원문 ↗</a></span>').join('');
  }

  // ───────────────────────── 자리별 색인 · 자리 카드 ─────────────────────────
  function renderCatCard(key, opts) {
    opts = opts || {};
    const box = $('#catcard');
    if (!key) { box.innerHTML = ''; return; }
    const c = state.catByKey[key];
    if (!c) {
      box.innerHTML = errPanel('그 자리를 찾지 못했어요',
        '‘' + esc(key) + '’라는 주소의 자리가 없습니다. 위 검색창에서 자리 이름(예: 커피, K-드라마)으로 다시 찾아 주세요.',
        '<button class="btn small" type="button" data-clearcat="1">색인 지우기</button>');
      return;
    }
    const t = c.timeline[c.timeline.length - 1];
    const r = c.runner;
    const diff = (t.s && t.s2) ? t.s - t.s2 : null;
    const pct = diff != null ? diff / t.s * 100 : null;
    const changedThisWeek = c.changes.length && c.changes[c.changes.length - 1].week === t.w;
    const reign = (c.leader.streak >= c.weeks && !c.changes.length)
      ? c.leader.streak + '주 내내 1위 (' + mmdd(c.firstWeek) + '~)'
      : c.leader.streak + '주째 1위';
    const tl = c.timeline.map((x, i) => {
      const prev = i ? c.timeline[i - 1] : null;
      const changed = prev && prev.n !== x.n;
      return '<div class="tl ' + (changed ? 'changed' : 'same') + '"><div class="w">' + mmdd(x.w) + '</div><div class="n">' + esc(x.n || '–') + '</div><div class="tag">' + (changed ? '새 주인 ↑' : (i === 0 ? '관측 시작' : '유지')) + '</div></div>';
    }).join('');
    const chg = c.changes.length
      ? '<ul class="changes">' + c.changes.slice().reverse().map(x => '<li><span class="d">' + mmdd(x.week) + ' 에디션</span><span class="from">' + esc(x.from) + '</span><span class="arrow">→</span><span class="to">' + esc(x.to) + '</span></li>').join('') + '</ul>'
      : '<p class="score" style="margin:8px 0 0">관측한 ' + c.weeks + '개 에디션(' + mmdd(c.firstWeek) + '~) 동안 1위가 한 번도 바뀌지 않았습니다.</p>';
    const w1 = 50, w2 = (r && t.s && t.s2) ? Math.max(4, Math.min(50, 50 * t.s2 / t.s)) : 0;
    const gurl = genrankCatUrl(c.key);
    const lurl = genrankBrandUrl(c.leader.name);
    const rurl = r ? genrankBrandUrl(r.name) : null;
    box.innerHTML = '<article class="card">' +
      '<p class="crumb">' + (c.parent ? '<span>' + esc(c.parent) + '</span><span class="sep">›</span>' : '') + '<b>' + esc(c.name) + '</b><span class="q">질문 ' + c.questions + ' · 브랜드 ' + c.brands.toLocaleString() + '</span></p>' +
      '<div class="o-label">이 자리의 주인 · GenRank.com ‘' + esc(c.name) + '’ 카테고리 순위</div><h3 class="o-name">' + (lurl ? '<a href="' + lurl + '" target="_blank" rel="noopener">' + esc(c.leader.name) + '</a>' : esc(c.leader.name)) + '</h3>' +
      '<div class="o-meta"><span class="badge reign">' + esc(reign) + '</span>' + (changedThisWeek ? '<span class="badge new">이번 주 새 주인</span>' : '') + '<span class="score">GenRank 점수 ' + esc(t.s) + '</span></div>' +
      (r ? '<div class="challenger"><div class="o-label" style="margin-top:0">문을 두드리는 쪽 · 2위 · GenRank.com 브랜드 페이지</div><div class="who">' + (rurl ? '<a href="' + rurl + '" target="_blank" rel="noopener">' + esc(r.name) + '</a>' : esc(r.name)) + '</div><div class="sub">' + r.streak + '주 연속 2위 · 점수 ' + esc(t.s2) + '</div><div class="sub">1위와 차이 <b>' + (diff == null ? '–' : fmt1(diff) + '점 (' + fmt1(pct) + '%)') + '</b>' + (pct != null && pct < 3 ? ' <span class="badge gap">역전 임박</span>' : '') + '</div></div>' : '') +
      (r ? '<div class="gapbar" title="1위와 2위의 점수 비율"><i style="width:' + w1 + '%"></i><i style="width:' + w2 + '%"></i></div><p class="score" style="margin:4px 0 0">막대 = 1위 점수(검정)와 2위 점수(빨강)의 비율 · 2위는 1위의 ' + (t.s2 / t.s * 100).toFixed(1) + '%</p>' : '') +
      '<div class="tl-row"><h4 class="h-small">4개 에디션, 1위 점수 추이</h4>' + spark(c.timeline.map(x => x.s), { w: 180, h: 30 }) + '</div>' +
      '<div class="timeline">' + tl + '</div>' +
      '<div class="tl-row"><h4 class="h-small">주인이 바뀐 순간</h4></div>' + chg +
      '<p class="cta-row"><button class="btn small" type="button" data-pin="' + esc(c.leader.name) + '">‘' + esc(c.leader.name) + '’ 레이더에 핀</button>' +
      (r ? '<button class="btn ghost small" type="button" data-duel="' + esc(c.leader.name + '|' + r.name) + '">1:1 맞대결</button>' : '') +
      '<a class="btn ghost small" href="' + gurl + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(c.name) + '’ 카테고리 순위 ↗</a>' +
      (lurl ? '<a class="btn ghost small" href="' + lurl + '" target="_blank" rel="noopener">‘' + esc(c.leader.name) + '’ 브랜드 페이지 ↗</a>' : '') + '</p>' +
      '<div class="cardfoot"><a href="c/' + encodeURIComponent(c.key) + '/">이 자리만 따로 적은 페이지 →</a><span class="score">출처: GenRank.com · 최신 에디션 ' + esc(t.w) + ' (방법론 v7)</span></div>' +
      '</article>';
    if (opts.setHash) {
      try { history.replaceState(null, '', location.pathname + location.search + '#c=' + encodeURIComponent(key)); } catch (e) { /* ignore */ }
    }
    document.title = c.name + ' 1위는 ' + c.leader.name + ' — 1위의 자리';
  }

  function searchCats(q) {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const starts = [], has = [];
    state.journal.categories.forEach(c => {
      const ln = c.name.toLowerCase();
      if (ln === s) starts.unshift(c);
      else if (ln.indexOf(s) === 0) starts.push(c);
      else if (ln.indexOf(s) > 0 || (c.parent || '').toLowerCase().indexOf(s) >= 0 || (c.leader.name || '').toLowerCase().indexOf(s) >= 0) has.push(c);
    });
    return starts.concat(has).slice(0, 10);
  }

  function attachCatSearch() {
    const input = $('#catq'), sugg = $('#catsugg');
    let hits = [];
    const close = () => { sugg.classList.remove('on'); input.setAttribute('aria-expanded', 'false'); };
    const open = () => {
      const q = input.value;
      if (!q.trim()) { close(); return; }
      hits = searchCats(q);
      if (!hits.length) {
        sugg.innerHTML = '<div class="empty">‘<b>' + esc(q.trim()) + '</b>’ 자리가 없어요. ‘커피’, ‘빵’, ‘신용카드’, ‘K-드라마’처럼 적어 보세요. <button class="linkbtn" type="button" data-clearcatsearch="1">검색 지우기</button></div>';
      } else {
        sugg.innerHTML = hits.map(c => '<button type="button" role="option" data-catpick="' + esc(c.key) + '"><span><b>' + esc(c.name) + '</b>' + (c.parent ? ' <small>' + esc(c.parent) + '</small>' : '') + '</span><small>1위 ' + esc(c.leader.name) + ' · ' + c.leader.streak + '주째</small></button>').join('');
      }
      sugg.classList.add('on'); input.setAttribute('aria-expanded', 'true');
    };
    input.addEventListener('input', open);
    input.addEventListener('focus', open);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); const f = sugg.querySelector('button[data-catpick]'); if (f) { const k = f.dataset.catpick; input.value = state.catByKey[k].name; close(); renderCatCard(k, { setHash: true }); } }
      if (e.key === 'Escape') close();
    });
    sugg.addEventListener('click', e => {
      const pick = e.target.closest('button[data-catpick]');
      if (pick) { const k = pick.dataset.catpick; input.value = state.catByKey[k].name; close(); renderCatCard(k, { setHash: true }); return; }
      if (e.target.closest('[data-clearcatsearch]')) { input.value = ''; close(); input.focus(); }
    });
    document.addEventListener('click', e => { if (!input.parentNode.contains(e.target)) close(); });
  }

  // ───────────────────────── 클릭 이벤트 (위임) ─────────────────────────
  function wireDelegates() {
    document.addEventListener('click', e => {
      const t = e.target;
      const retry = t.closest('[data-retry]');
      if (retry) { boot(); return; }
      const refresh = t.closest('[data-refresh]');
      if (refresh) { boot(true); return; }
      const pin = t.closest('[data-pin]');
      if (pin) {
        const name = pin.dataset.pin;
        if (addWatch(name)) { renderWatchlist(); refreshSnapshot(); }
        return;
      }
      const rem = t.closest('[data-remove]');
      if (rem) { removeWatch(rem.dataset.remove); return; }
      const cp = t.closest('[data-copy]');
      if (cp) { copyText(summaryText(cp.dataset.copy), '3줄 요약을 복사했어요'); return; }
      const cd = t.closest('[data-copyd]');
      if (cd) {
        const parts = cd.dataset.copyd.split('|');
        const url = location.origin + location.pathname + '?watch=' + encodeURIComponent(parts[0]) + ',' + encodeURIComponent(parts[1]) + '&duel=1';
        copyText('[' + parts[0] + ' vs ' + parts[1] + '] GenRank.com AI 추천 순위 맞대결 — 1위의 자리: ' + url, '맞대결 공유 링크를 복사했어요');
        return;
      }
      const sb = t.closest('[data-sharebrand]');
      if (sb) {
        const name = sb.dataset.sharebrand;
        const url = location.origin + location.pathname + '?watch=' + encodeURIComponent(name);
        copyText('[' + name + '] GenRank.com AI 추천 순위 주간 레이더 — 1위의 자리: ' + url, '레이더 공유 링크를 복사했어요');
        return;
      }
      const pb = t.closest('[data-pinboth]');
      if (pb) {
        const parts = pb.dataset.pinboth.split('|');
        let added = 0;
        parts.forEach(n => { if (addWatch(n, true)) added++; });
        renderWatchlist(); refreshSnapshot();
        toast(added ? added + '개 브랜드를 레이더에 핀했어요' : '이미 핀한 브랜드예요');
        return;
      }
      const duel = t.closest('[data-duel]');
      if (duel) {
        const parts = duel.dataset.duel.split('|');
        openDuel(parts[0], parts[1]);
        return;
      }
      const dc = t.closest('[data-duelcat]');
      if (dc) { state.duel.cat = dc.dataset.duelcat; renderDuel(); return; }
      const pd = t.closest('[data-pickduel]');
      if (pd) {
        const n = pd.dataset.pickduel;
        if (!state.brands[state.duel.a]) { state.duel.a = n; $('#duelA').value = n; }
        else { state.duel.b = n; $('#duelB').value = n; }
        renderDuel(); return;
      }
      const cat = t.closest('[data-cat]');
      if (cat) {
        renderCatCard(cat.dataset.cat, { setHash: true });
        const sec = $('#index');
        if (sec) { try { sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { sec.scrollIntoView(); } }
        return;
      }
      if (t.closest('[data-clearcat]')) { $('#catcard').innerHTML = ''; try { history.replaceState(null, '', location.pathname + location.search); } catch (err) { /* */ } return; }
      const tb = t.closest('[data-togglebrand]');
      if (tb) {
        state.watchExpanded = state.watchExpanded || {};
        const n = tb.dataset.togglebrand;
        state.watchExpanded[n] = !state.watchExpanded[n];
        renderWatchlist(); return;
      }
    });
  }

  // ───────────────────────── 부트 ─────────────────────────
  function validate(journal, brands, dispatch) {
    if (!journal || !Array.isArray(journal.categories) || !journal.categories.length) throw new AppError('empty', 'journal.json');
    if (brands !== null && (typeof brands !== 'object' || !Object.keys(brands).length)) throw new AppError('empty', 'brands.json');
  }

  let booting = false;
  async function boot(manual) {
    if (booting) return;
    booting = true;
    try {
      if (manual) toast('새 데이터를 불러오는 중…');
      const results = await Promise.allSettled([
        fetchJSON('data/journal.json', 'journal.json'),
        fetchJSON('data/brands.json', 'brands.json'),
        fetchJSON('data/dispatch.json', 'dispatch.json'),
        fetchJSON('data/meta.json', 'meta.json')
      ]);
      state.loadErrors = {};
      ['journal', 'brands', 'dispatch', 'meta'].forEach((k, i) => {
        const r = results[i];
        if (r.status === 'fulfilled') state[k] = r.value;
        else { state[k] = null; state.loadErrors[k] = r.reason; }
      });
      // brands.json은 문서 전체({edition, brands:{이름: {...}}}) — 앱에서는 이름→기록 맵만 쓴다.
      state.brands = (state.brands && state.brands.brands && typeof state.brands.brands === 'object') ? state.brands.brands : null;
      if (!state.brands && !state.loadErrors.brands) state.loadErrors.brands = new AppError('empty', 'brands.json');

      if (!state.journal || !Array.isArray(state.journal.categories) || !state.journal.categories.length) {
        const err = state.loadErrors.journal || new AppError('empty', 'journal.json');
        const main = $('#heroline'); if (main) main.textContent = '데이터를 불러오지 못했어요';
        $('#since').innerHTML = bootErrorHTML(err);
        $('#watchlist').innerHTML = ''; $('#stories').innerHTML = ''; $('#duelcard').innerHTML = '';
        return;
      }
      validate(state.journal, state.brands, state.dispatch);

      state.catByKey = {};
      state.journal.categories.forEach(c => { state.catByKey[c.key] = c; });
      state.brandNames = state.brands ? Object.keys(state.brands).sort((a, b) => a.localeCompare(b, 'ko')) : [];

      // 저장된 핀 · 지난 방문
      const savedWatch = store.get(K_WATCH, []);
      state.watch = Array.isArray(savedWatch) ? savedWatch.filter(n => state.brands && state.brands[n]) : [];
      state.prevVisit = store.get(K_VISIT, null);
      state.bootDiff = computeDiff();

      renderIssuebar();
      renderHero();
      renderSince();
      renderQuickBrands();
      renderWatchlist();
      renderDuelPresets();
      renderDuel();
      renderDispatch();
      attachCatSearch();

      // URL 공유 파라미터 (?watch=스타벅스,모모스커피  /  ?watch=..&duel=1  /  ?duel=스타벅스|모모스커피)
      applyURLParams();

      // 데이터 일부만 실패(느린 응답 포함)한 경우에도 나머지 화면은 그대로 쓰고, 안내를 띄운다
      const failedKeys = Object.keys(state.loadErrors || {});
      if (failedKeys.length) {
        const slowKs = failedKeys.filter(k => state.loadErrors[k] && state.loadErrors[k].kind === 'slow');
        const msg = slowKs.length
          ? '응답이 느려 ' + slowKs.join('·') + '를 ' + (SLOW_MS / 1000) + '초 안에 받지 못했어요. 받은 데이터로 화면을 그렸고, 다시 시도하면 다시 요청합니다. '
          : '일부 데이터(' + failedKeys.join('·') + ')를 불러오지 못했어요. 나머지 화면은 그대로 동작합니다. ';
        showWatchNotice(msg + '<button class="linkbtn" type="button" data-retry="1">다시 시도</button>', true);
      }

      // 해시 #c=key
      const m = location.hash.match(/c=([^&]+)/);
      if (m) renderCatCard(decodeURIComponent(m[1]));

      // 이번 방문 스냅샷 저장 (다음 방문에서 비교)
      refreshSnapshot();

      if (manual) toast('최신 데이터로 새로 고쳤어요');
    } catch (err) {
      const main = $('#heroline'); if (main) main.textContent = '데이터를 불러오지 못했어요';
      $('#since').innerHTML = bootErrorHTML(err);
    } finally {
      booting = false;
    }
  }

  function applyURLParams() {
    let params;
    try { params = new URLSearchParams(location.search); } catch (e) { return; }
    const watchParam = params.get('watch');
    const duelParam = params.get('duel');
    const msgs = [], errs = [];
    if (!state.brands) {
      if (watchParam || duelParam) showWatchNotice('공유 링크를 받았지만 브랜드 색인(brands.json)을 불러오지 못해 열지 못했어요. 위의 <b>다시 시도</b>를 눌러 주세요.', true);
      return;
    }
    let names = [];
    if (watchParam) {
      const parts = watchParam.split(',').map(s => s.trim()).filter(Boolean);
      parts.forEach(n => {
        if (state.brands[n]) { if (state.watch.indexOf(n) < 0) { state.watch.push(n); names.push(n); } }
        else errs.push(n);
      });
      if (names.length) { store.set(K_WATCH, state.watch); renderWatchlist(); msgs.push('공유 링크에서 <b>' + names.length + '개 브랜드</b>를 내 레이더에 추가했어요.'); }
    }
    if (duelParam) {
      if (duelParam === '1' && watchParam) {
        const parts = watchParam.split(',').map(s => s.trim()).filter(Boolean);
        if (parts.length >= 2) openDuel(parts[0], parts[1]);
      } else if (duelParam !== '1') {
        const parts = duelParam.split(/[|,]/).map(s => s.trim()).filter(Boolean);
        if (parts.length >= 2) openDuel(parts[0], parts[1]);
      }
    }
    if (errs.length) errs.forEach(n => msgs.push('‘<b>' + esc(n) + '</b>’는 이번 주 상위 10위 안에 없어 건너뛰었어요.'));
    if (msgs.length) {
      showWatchNotice(msgs.join(' ') + ' <button class="linkbtn" type="button" data-dismissnotice="1">알림 닫기</button>', errs.length === Math.max(1, errs.length) && !names.length && !duelParam);
    }
    if (watchParam || duelParam) {
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ignore */ }
    }
  }

  function renderQuickBrands() {
    const box = $('#quickbrands');
    if (!state.brands) { box.innerHTML = ''; return; }
    const examples = ['스타벅스', '모모스커피', '숨고', '쿠팡', 'ChatGPT', '유니클로', '다이소', '무신사 스탠다드', '토스'];
    const present = examples.filter(n => state.brands[n]);
    box.innerHTML = '<span class="wparent" style="align-self:center">예시:</span>' + present.map(n => '<button type="button" class="chip" data-pin="' + esc(n) + '">+ ' + esc(n) + '</button>').join('');
  }

  function renderDuelPresets() {
    const box = $('#duelpairs');
    const d = state.dispatch;
    if (!state.brands || !d || !d.stories) { box.innerHTML = ''; return; }
    const seen = {};
    const pairs = [];
    d.stories.forEach(s => {
      const p = s.duel || [];
      if (p.length >= 2 && state.brands[p[0]] && state.brands[p[1]] && !seen[p[0] + '|' + p[1]]) { seen[p[0] + '|' + p[1]] = 1; pairs.push(p); }
    });
    box.innerHTML = '<span class="wparent" style="align-self:center">이번 주 예시:</span>' + pairs.slice(0, 5).map(p => '<button type="button" class="chip" data-duel="' + esc(p[0] + '|' + p[1]) + '">' + esc(p[0]) + ' vs ' + esc(p[1]) + '</button>').join('');
    // 첫 방문에도 1:1 맞대결이 실제 데이터로 바로 보이도록, 이번 주 첫 예시 쌍을 기본으로 그린다.
    if (!state.duel.a && !state.duel.b && pairs.length) {
      state.duel = { a: pairs[0][0], b: pairs[0][1], cat: null, example: true };
      $('#duelA').value = pairs[0][0]; $('#duelB').value = pairs[0][1];
    }
  }

  // ───────────────────────── 시작 ─────────────────────────
  function init() {
    const bq = $('#brandq'), bs = $('#brandsugg');
    attachBrandSearch(bq, bs, name => {
      bq.value = '';
      if (addWatch(name)) { renderWatchlist(); refreshSnapshot(); }
    });
    attachBrandSearch($('#duelA'), $('#duelAsugg'), name => { state.duel.a = name; state.duel.cat = null; state.duel.example = false; renderDuel(); });
    attachBrandSearch($('#duelB'), $('#duelBsugg'), name => { state.duel.b = name; state.duel.cat = null; state.duel.example = false; renderDuel(); });
    wireDelegates();
    document.addEventListener('click', e => {
      if (e.target.closest('[data-dismissnotice]')) showWatchNotice('');
      if (e.target.closest('#copydlgclose')) { const d = $('#copydlg'); if (d && d.close) d.close(); }
    });
    window.addEventListener('hashchange', () => {
      const m = location.hash.match(/c=([^&]+)/);
      if (m && state.journal) { const k = decodeURIComponent(m[1]); renderCatCard(k); }
    });
    window.addEventListener('online', () => { if (!state.journal && !booting) boot(); });
    window.addEventListener('offline', () => toast('오프라인 상태예요. 연결되면 자동으로 다시 불러옵니다.'));

    boot();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
