#!/usr/bin/env python3
"""data/journal.json·dispatch.json으로 정적 산출물을 만든다.

출력
  c/{key}/index.html    자리마다 따로 열리는 정적 페이지 281장 (검색·AI 검색용)
  sitemap.xml, robots.txt
  feed.xml              이번 주 자리 교체 통신 RSS 2.0 피드 (매주 새 에디션이 오면 새 항목)
  edition-checkin.ics   매주 일요일 새 에디션 체크인 반복 일정 (RFC 5545)
  data/meta.json        생성 시각·에디션·자리 수·교체 수·빌드 커밋 해시 (화면 배지가 읽음)

안정성: journal.json/dispatch.json이 없거나 비어 있으면 기존 산출물을 덮어쓰지 않고 종료 코드 1로 멈춘다.
"""
import datetime
import email.utils
import html
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SITE = 'https://wlsdnn1212-eng.github.io/first-place-journal'
KST = datetime.timezone(datetime.timedelta(hours=9))
e = html.escape
mmdd = lambda w: (w[5:7] + '.' + w[8:10]) if w else ''


def die(msg):
    print('[build_pages] ERROR:', msg, file=sys.stderr, flush=True)
    sys.exit(1)


def load(name):
    p = ROOT / 'data' / name
    try:
        with open(p, encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        die('data/%s 이 없습니다. 먼저 build_data.py를 실행해 주세요.' % name)
    except json.JSONDecodeError as ex:
        die('data/%s JSON이 깨졌습니다: %s' % (name, ex))


def git_commit():
    try:
        out = subprocess.run(['git', '-C', str(ROOT), 'rev-parse', '--short', 'HEAD'],
                             capture_output=True, text=True, timeout=10)
        if out.returncode == 0 and out.stdout.strip():
            return out.stdout.strip()
    except Exception:  # noqa: BLE001 — git이 없는 환경(로컬 빌드)에서도 계속
        pass
    return 'local'


def gap(c):
    t = c['timeline'][-1]
    if not t['s'] or not t['s2']:
        return None, None
    return t['s'] - t['s2'], (t['s'] - t['s2']) / t['s'] * 100


def page(c, meta):
    t = c['timeline'][-1]
    diff, pct = gap(c)
    r = c['runner']
    chg_last = bool(c['changes']) and c['changes'][-1]['week'] == t['w']
    reign = (f"{c['leader']['streak']}주 내내 1위 ({mmdd(c['firstWeek'])}~)" if c['leader']['streak'] >= c['weeks'] and not c['changes']
             else f"{c['leader']['streak']}주째 1위")
    tl = []
    for i, x in enumerate(c['timeline']):
        prev = c['timeline'][i - 1] if i else None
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
        gap_badge = ' <span class="badge gap">역전 임박</span>' if pct < 3 else ''
        challenger = (f'<div class="challenger"><div class="o-label">문을 두드리는 쪽 · 2위 · GenRank.com 브랜드 페이지</div>'
                      f'<div class="who">{(f"<a href=\"https://www.genrank.com/ko-kr/e/{e(r["slug"])}\" target=\"_blank\" rel=\"noopener\">{e(r["name"])}</a>" if r.get("slug") else e(r["name"]))}</div><div class="sub">{r["streak"]}주 연속 2위 · 점수 {e(str(t["s2"]))}</div>'
                      f'<div class="sub">1위와 차이 <b>{diff:.1f}점 ({pct:.1f}%)</b>{gap_badge}</div></div>')
    desc = f'{c["name"]} 자리의 AI 추천 1위는 {c["leader"]["name"]}, {c["leader"]["streak"]}주째.'
    if r:
        desc += f' 2위 {r["name"]}와 {diff:.1f}점({pct:.1f}%) 차.'
    desc += f' GenRank.com 주간 에디션 {c["firstWeek"]}~{meta["edition"]} 기록.'
    title = f'{c["name"]} 1위는 {c["leader"]["name"]} ({c["leader"]["streak"]}주째) — 1위의 자리'
    url = f'{SITE}/c/{c["key"]}/'
    leader = c['leader']['name']
    leader_slug = c['leader'].get('slug')
    runner_slug = r.get('slug') if r else None
    duel = [leader] + ([r['name']] if r else [])
    duel_q = '|'.join(duel)
    leader_link = (f'<a href="https://www.genrank.com/ko-kr/e/{e(leader_slug)}" target="_blank" rel="noopener">{e(leader)}</a>'
                   if leader_slug else e(leader))
    runner_link = '' if not r else (f'<a href="https://www.genrank.com/ko-kr/e/{e(runner_slug)}" target="_blank" rel="noopener">{e(r["name"])}</a>' if runner_slug else e(r['name']))
    return f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="article"><meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" title="1위의 자리 — 이번 주 자리 교체 통신" href="{SITE}/feed.xml">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="../../style.css?v=7">
</head><body class="subpage"><div class="wrap">
<header class="masthead">
  <a class="brand" href="../../"><span class="mark">1위</span><span class="bt">1위의 자리<small>GenRank.com 주간 1위 레이더</small></span></a>
  <nav class="mastnav"><a href="../../">레이더 열기</a><a href="https://www.genrank.com/ko-kr/c/{e(c["key"])}" target="_blank" rel="noopener">GenRank.com 원문 ↗</a></nav>
</header>
<article class="card catcard">
<p class="crumb">{f'<span>{e(c["parent"])}</span><span class="sep">›</span>' if c.get('parent') else ''}<b>{e(c["name"])}</b><span class="q">질문 {c["questions"]} · 브랜드 {c["brands"]}</span></p>
<div class="o-label">이 자리의 주인 · GenRank.com 브랜드 페이지로 이동</div>
<h1 class="o-name">{leader_link}</h1>
<div class="o-meta"><span class="badge reign">{e(reign)}</span>{'<span class="badge new">이번 주 새 주인</span>' if chg_last else ''}
<span class="score">GenRank 점수 {e(str(t["s"]))}</span></div>
{challenger}
<div class="tl-row"><h2 class="h-small">4개 에디션, 이 자리의 주인</h2><span class="score">에디션 기준일(일요일 시작 주)</span></div>
<div class="timeline">{''.join(tl)}</div>
<div class="tl-row"><h2 class="h-small">주인이 바뀐 순간</h2></div>
{chg}
<p class="cta-row">
  <a class="btn" href="../../?watch={e(leader)}">‘{e(leader)}’를 내 레이더에 핀하기</a>
  <a class="btn ghost" href="../../?duel={e(duel_q)}">1:1 맞대결로 보기</a>
</p>
<div class="cardfoot"><a href="https://www.genrank.com/ko-kr/c/{e(c["key"])}" target="_blank" rel="noopener">GenRank.com에서 ‘{e(c["name"])}’ 전체 순위 보기 →</a>
<a href="../../#c={e(c["key"])}">레이더에서 이 자리 카드 열기 →</a></div>
<p class="src-row">이 페이지의 숫자가 나온 GenRank.com 원문: <a href="https://www.genrank.com/ko-kr/c/{e(c["key"])}" target="_blank" rel="noopener">‘{e(c["name"])}’ 카테고리 순위 ↗</a>
{f' · <a href="https://www.genrank.com/ko-kr/e/{e(leader_slug)}" target="_blank" rel="noopener">‘{e(leader)}’ 브랜드 페이지 ↗</a>' if leader_slug else ''}
{f' · <a href="https://www.genrank.com/ko-kr/e/{e(runner_slug)}" target="_blank" rel="noopener">‘{e(r["name"])}’ 브랜드 페이지 ↗</a>' if runner_slug else ''}</p>
<p class="score" style="margin:12px 0 0">출처: GenRank.com · 한국어 지수 · 최신 에디션 {e(t["w"])} (방법론 v7) · 데이터 생성 {e(meta["generatedAtKst"])}</p>
</article>
<p style="margin:18px 0"><a href="../../">← 내 브랜드 레이더 · 이번 주 자리 교체 통신으로 돌아가기</a></p>
<footer><span>1위의 자리 — GenRank.com 데이터를 읽어 만든 주간 관측 노트 · 출처: GenRank.com</span><span>만든 사람 OK AI Lab · 빌드 {e(meta["buildCommit"])}</span></footer>
</div></body></html>'''


def rfc822(dt):
    return email.utils.format_datetime(dt.astimezone(KST))


def build_feed(d, dispatch, meta, now):
    ed = meta['edition']
    items = []
    for i, s in enumerate(dispatch['stories']):
        link = f'{SITE}/#c={s["catKey"]}'
        items.append(
            '    <item>\n'
            f'      <title>{e("[" + s["kicker"] + "] " + s["title"])}</title>\n'
            f'      <link>{e(link)}</link>\n'
            f'      <guid isPermaLink="false">first-place-journal/{ed}/{e(s["catKey"])}</guid>\n'
            f'      <pubDate>{rfc822(now)}</pubDate>\n'
            f'      <description>{e(s["body"])}</description>\n'
            '    </item>')
    nl = dispatch['newThisWeek'][:14]
    if nl:
        names = ', '.join(f'{x["name"]}({x["to"]})' for x in nl)
        items.append(
            '    <item>\n'
            f'      <title>{e("이번 주 새 주인이 된 자리 " + str(dispatch["newCount"]) + "곳")}</title>\n'
            f'      <link>{e(SITE + "/#dispatch")}</link>\n'
            f'      <guid isPermaLink="false">first-place-journal/{ed}/new-leaders</guid>\n'
            f'      <pubDate>{rfc822(now)}</pubDate>\n'
            f'      <description>{e("2026-12-27 에디션에서 1위가 바뀐 자리: " + names + (" 등" if dispatch["newCount"] > len(nl) else ""))}</description>\n'
            '    </item>')
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
           '  <channel>\n'
           '    <title>1위의 자리 — 이번 주 자리 교체 통신</title>\n'
           f'    <link>{SITE}/</link>\n'
           f'    <atom:link href="{SITE}/feed.xml" rel="self" type="application/rss+xml"/>\n'
           '    <description>GenRank.com 주간 에디션에서 AI 추천 1위가 바뀐 자리, 아슬아슬한 점수 차, 오래 버틴 독주를 매주 골라 정리합니다.</description>\n'
           '    <language>ko</language>\n'
           f'    <lastBuildDate>{rfc822(now)}</lastBuildDate>\n'
           f'    <ttl>720</ttl>\n' + '\n'.join(items) + '\n  </channel>\n</rss>\n')
    (ROOT / 'feed.xml').write_text(xml, encoding='utf-8')


def build_ics(meta, now):
    ed = datetime.date.fromisoformat(meta['edition'])
    nxt = ed + datetime.timedelta(days=7)
    start_kst = datetime.datetime(nxt.year, nxt.month, nxt.day, 9, 0, tzinfo=KST)
    end_kst = start_kst + datetime.timedelta(minutes=30)
    fmt = lambda dt: dt.astimezone(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    lines = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//OK AI Lab//1위의 자리//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
        'X-WR-CALNAME:1위의 자리 — GenRank 주간 에디션 체크인',
        'BEGIN:VEVENT',
        f'UID:first-place-journal-weekly@{SITE.split("//")[1].split("/")[0]}',
        f'DTSTAMP:{fmt(now)}',
        f'DTSTART:{fmt(start_kst)}',
        f'DTEND:{fmt(end_kst)}',
        'RRULE:FREQ=WEEKLY;BYDAY=SU',
        'SUMMARY:GenRank.com 새 에디션 — 내 브랜드 레이더 확인',
        f'DESCRIPTION:GenRank.com에 새 주간 에디션이 올라왔습니다. 1위의 자리에서 핀해 둔 브랜드의 순위와 점수 차를 확인하세요. {SITE}/',
        f'URL:{SITE}/',
        'BEGIN:VALARM', 'TRIGGER:-PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:1위의 자리 — 새 에디션 확인', 'END:VALARM',
        'END:VEVENT', 'END:VCALENDAR', ''
    ]
    (ROOT / 'edition-checkin.ics').write_bytes('\r\n'.join(lines).encode('utf-8'))


def main():
    d = load('journal.json')
    dispatch = load('dispatch.json')
    if not d.get('categories'):
        die('journal.json에 categories가 없습니다.')
    now = datetime.datetime.now(KST)
    meta = {
        'edition': d['edition'],
        'editions': d.get('editionsAll', []),
        'editionCount': d['weeks'],
        'generatedAt': now.isoformat(timespec='seconds'),
        'generatedAtKst': now.strftime('%Y-%m-%d %H:%M') + ' KST',
        'source': 'GenRank.com 공개 API v2',
        'categories': d['totalCategories'],
        'changesTotal': d['totalChanges'],
        'newLeadersThisWeek': dispatch.get('newCount', 0),
        'steadyCount': d['steadyCount'],
        'avgReignWeeks': d.get('avgReignWeeks'),
        'nextEdition': (datetime.date.fromisoformat(d['edition']) + datetime.timedelta(days=7)).isoformat(),
        'buildCommit': git_commit(),
        'appVersion': 'v5',
        'scheduleCron': '0 22 * * 0',
        'scheduleWorkflow': '.github/workflows/weekly-update.yml',
        'site': SITE + '/',
        'feed': SITE + '/feed.xml',
        'ics': SITE + '/edition-checkin.ics',
    }

    urls = [f'{SITE}/']
    out = ROOT / 'c'
    for c in d['categories']:
        p = out / c['key']
        p.mkdir(parents=True, exist_ok=True)
        (p / 'index.html').write_text(page(c, meta), encoding='utf-8')
        urls.append(f'{SITE}/c/{c["key"]}/')
    with open(ROOT / 'sitemap.xml', 'w', encoding='utf-8') as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
        for u in urls:
            f.write(f'<url><loc>{u}</loc><lastmod>{meta["edition"]}</lastmod></url>\n')
        f.write('</urlset>\n')
    (ROOT / 'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: ' + SITE + '/sitemap.xml\n', encoding='utf-8')

    build_feed(d, dispatch, meta, now)
    build_ics(meta, now)

    tmp = ROOT / 'data' / 'meta.json.tmp'
    tmp.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8')
    tmp.replace(ROOT / 'data' / 'meta.json')
    print('[build_pages] 자리 페이지 %d장 · sitemap %d URL · feed.xml %d항목 · ics · meta.json (커밋 %s, %s)'
          % (len(urls) - 1, len(urls), len(dispatch['stories']) + 1, meta['buildCommit'], meta['generatedAtKst']))


if __name__ == '__main__':
    main()
