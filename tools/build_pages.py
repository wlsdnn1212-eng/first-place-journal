#!/usr/bin/env python3
"""data/journal.json으로 카테고리마다 따로 열리는 정적 페이지(c/{key}/index.html)와 sitemap.xml을 만든다.
검색엔진·AI 검색이 카테고리 이름으로 찾아 읽을 수 있게, 제목·설명·본문을 첫 HTML에 그대로 넣는다.
"""
import json, os, html, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://wlsdnn1212-eng.github.io/first-place-journal'
d = json.load(open(ROOT / 'data' / 'journal.json'))
e = html.escape
mmdd = lambda w: w[5:7] + '.' + w[8:10]

def gap(c):
    t = c['timeline'][-1]
    if not t['s'] or not t['s2']:
        return None, None
    return t['s'] - t['s2'], (t['s'] - t['s2']) / t['s'] * 100

def page(c):
    t = c['timeline'][-1]
    diff, pct = gap(c)
    r = c['runner']
    chg_last = c['changes'][-1]['week'] == t['w'] if c['changes'] else False
    reign = (f"{c['leader']['streak']}주 내내 1위 ({mmdd(c['firstWeek'])}~)" if c['leader']['streak'] >= c['weeks'] and not c['changes']
             else f"{c['leader']['streak']}주째 1위")
    tl = []
    for i, x in enumerate(c['timeline']):
        prev = c['timeline'][i-1] if i else None
        changed = bool(prev and prev['n'] != x['n'])
        tl.append(f'<div class="tl {"changed" if changed else "same"}"><div class="w">{mmdd(x["w"])}</div>'
                  f'<div class="n">{e(x["n"] or "–")}</div>'
                  f'<div class="tag">{"새 주인 ↑" if changed else ("관측 시작" if i == 0 else "유지")}</div></div>')
    if c['changes']:
        chg = '<ul class="changes">' + ''.join(
            f'<li><span class="d">{mmdd(x["week"])} 에디션</span><span class="from">{e(x["from"])}</span>'
            f'<span class="arrow">→</span><span class="to">{e(x["to"])}</span></li>' for x in reversed(c['changes'])) + '</ul>'
    else:
        chg = f'<p class="score" style="margin:8px 0 0">관측한 {c["weeks"]}개 에디션({mmdd(c["firstWeek"])}~) 동안 1위가 한 번도 바뀌지 않았습니다.</p>'
    challenger = ''
    if r:
        challenger = (f'<div class="challenger"><div class="o-label">문을 두드리는 쪽 · 2위</div>'
                      f'<div class="who">{e(r["name"])}</div><div class="sub">{r["streak"]}주 연속 2위 · 점수 {e(str(t["s2"]))}</div>'
                      f'<div class="sub">1위와 차이 <b>{diff:.1f}점 ({pct:.1f}%)</b>{" <span class=\"badge gap\">역전 임박</span>" if pct < 3 else ""}</div></div>')
    desc = f'{c["name"]} 자리의 AI 추천 1위는 {c["leader"]["name"]}, {c["leader"]["streak"]}주째.'
    if r: desc += f' 2위 {r["name"]}와 {diff:.1f}점({pct:.1f}%) 차.'
    desc += f' GenRank.com 주간 에디션 {c["firstWeek"]}~{d["edition"]} 기록.'
    title = f'{c["name"]} 1위는 {c["leader"]["name"]} ({c["leader"]["streak"]}주째) — 1위의 자리'
    url = f'{SITE}/c/{c["key"]}/'
    return f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="article"><meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="../../style.css?v=3">
</head><body><div class="wrap">
<header class="top"><div class="brand"><div class="mark">1위</div><div>1위의 자리<small>GenRank.com 주간 1위 수성일지</small></div></div>
<a class="src" href="https://www.genrank.com/ko-kr/c/{e(c["key"])}" target="_blank" rel="noopener">원본 지수 GenRank.com ↗</a></header>
<article class="card" style="margin-top:28px">
<div class="crumb">{f'<span>{e(c["parent"])}</span><span class="sep">›</span>' if c.get('parent') else ''}<b>{e(c["name"])}</b>
<span class="q">질문 {c["questions"]} · 브랜드 {c["brands"]}</span></div>
<h1 class="o-name" style="margin-top:12px">{e(c["leader"]["name"])}</h1>
<div class="o-label">이 자리의 주인</div>
<div class="o-meta"><span class="badge reign">{e(reign)}</span>{'<span class="badge new">이번 주 새 주인</span>' if chg_last else ''}
<span class="score">GenRank 점수 {e(str(t["s"]))}</span></div>
{challenger}
<div class="tl-row"><h2 style="font-size:13px;letter-spacing:.08em;color:var(--muted);margin:0">4개 에디션, 이 자리의 주인</h2><span class="score">에디션 기준일(일요일 시작 주)</span></div>
<div class="timeline">{''.join(tl)}</div>
<div class="tl-row"><h2 style="font-size:13px;letter-spacing:.08em;color:var(--muted);margin:0">주인이 바뀐 순간</h2></div>
{chg}
<div class="cardfoot"><a href="https://www.genrank.com/ko-kr/c/{e(c["key"])}" target="_blank" rel="noopener">GenRank.com에서 ‘{e(c["name"])}’ 전체 순위 보기 →</a>
<a href="../../#c={e(c["key"])}">검색·공유용 카드로 열기 →</a></div>
<p class="score" style="margin:12px 0 0">출처: GenRank.com · 한국어 지수 · 최신 에디션 {e(t["w"])} (방법론 v7.3) · 데이터 조회 2026-12-30</p>
</article>
<p style="margin:18px 0"><a href="../../">← 281개 자리 전체 목록·검색</a></p>
<footer><span>1위의 자리 — GenRank.com 데이터를 읽어 만든 주간 관측 노트 · 출처: GenRank.com</span><span>만든 사람 OK AI Lab · 데이터 조회 2026-12-30</span></footer>
</div></body></html>'''

urls = [f'{SITE}/']
out = ROOT / 'c'
for c in d['categories']:
    p = out / c['key']
    p.mkdir(parents=True, exist_ok=True)
    (p / 'index.html').write_text(page(c), encoding='utf-8')
    urls.append(f'{SITE}/c/{c["key"]}/')
with open(ROOT / 'sitemap.xml', 'w', encoding='utf-8') as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    for u in urls:
        f.write(f'<url><loc>{u}</loc><lastmod>2026-12-30</lastmod></url>\n')
    f.write('</urlset>\n')
(ROOT / 'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: ' + SITE + '/sitemap.xml\n', encoding='utf-8')
print('pages', len(urls) - 1)
