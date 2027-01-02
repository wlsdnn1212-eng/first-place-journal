#!/usr/bin/env python3
"""사이트 건강검진 — GitHub Actions의 매 실행에서 돌고, 로컬에서도 같은 검사를 한다.

검사 항목: 필수 파일 · GenRank.com API 호출 코드 · 데이터 개수 · 281개 정적 페이지의 canonical/og ·
sitemap URL 수 · feed.xml 파싱 · edition-checkin.ics · index.html 메타 · API 키 노출 여부.
하나라도 실패하면 종료 코드 1. (외부 네트워크는 쓰지 않는다.)
"""
import json
import pathlib
import re
import sys
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent
SITE = 'https://wlsdnn1212-eng.github.io/first-place-journal'
fails, oks = [], []


def ok(msg):
    oks.append(msg)
    print('  PASS', msg)


def bad(msg):
    fails.append(msg)
    print('  FAIL', msg)


def check(cond, msg):
    ok(msg) if cond else bad(msg)
    return cond


def read(p):
    try:
        return (ROOT / p).read_text(encoding='utf-8')
    except Exception as ex:  # noqa: BLE001
        bad('%s 를 읽지 못함: %s' % (p, ex))
        return ''


def main():
    print('== 1. 필수 파일 ==')
    for f in ['genrank_api.py', 'build_data.py', 'build_pages.py', 'verify.py', 'index.html', 'style.css', 'app.js',
              'feed.xml', 'edition-checkin.ics', 'sitemap.xml', 'robots.txt', 'og.png', 'weekly-update.yml', 'README.md',
              '.github/workflows/weekly-update.yml',
              'data/meta.json', 'data/journal.json', 'data/brands.json', 'data/dispatch.json']:
        check((ROOT / f).exists(), f)

    print('== 2. GenRank.com API 코드 (저장소 최상단) ==')
    api = read('genrank_api.py')
    check('/api/v2' in api and 'Authorization' in api and 'Bearer' in api and '/history' in api,
          'genrank_api.py 가 GenRank.com API v2(/categories, /history)를 Bearer 키로 호출')
    check('GENRANK_API_KEY' in api and not re.search(r'grk_[A-Za-z0-9]{8,}', api), 'API 키는 환경변수에서만 읽음(하드코딩 없음)')

    print('== 3. 데이터 ==')
    try:
        j = json.loads(read('data/journal.json'))
        b = json.loads(read('data/brands.json'))
        d = json.loads(read('data/dispatch.json'))
        m = json.loads(read('data/meta.json'))
    except json.JSONDecodeError as ex:
        bad('데이터 JSON 파싱 실패: %s' % ex)
        return finish()
    cats = j.get('categories', [])
    check(len(cats) >= 200, '자리 %d개' % len(cats))
    check(len(cats) == m.get('categories') == j.get('totalCategories'), 'meta·journal 자리 수 일치')
    check(len(b.get('brands', {})) >= 200, '레이더 브랜드 색인 %d개' % len(b.get('brands', {})))
    check(len(d.get('stories', [])) >= 3, '이번 주 통신 %d꼭지' % len(d.get('stories', [])))
    check(bool(re.match(r'^\d{4}-\d{2}-\d{2}$', m.get('edition', ''))), 'meta.edition = %s' % m.get('edition'))
    for k in ['generatedAt', 'generatedAtKst', 'buildCommit', 'nextEdition', 'changesTotal', 'newLeadersThisWeek']:
        check(bool(m.get(k)) or m.get(k) == 0, 'meta.%s = %s' % (k, m.get(k)))
    check(m.get('edition') == j.get('edition'), 'meta.edition == journal.edition')
    check(bool(d.get('previewBrands')) and all(pv in b.get('brands', {}) for pv in d.get('previewBrands', [])),
          'dispatch.previewBrands = %s (첫 화면 대표 브랜드)' % d.get('previewBrands'))
    slugs_ok = sum(1 for v in b.get('brands', {}).values() if v.get('slug'))
    check(slugs_ok == len(b.get('brands', {})), '브랜드 slug %d/%d (GenRank.com /ko-kr/e/ 링크용)' % (slugs_ok, len(b.get('brands', {}))))
    wf = read('.github/workflows/weekly-update.yml')
    check("cron: '0 22 * * 0'" in wf and 'workflow_dispatch' in wf, '주간 갱신 일정 코드 (.github/workflows/weekly-update.yml cron 0 22 * * 0)')
    rootwf = read('weekly-update.yml')
    check("cron: '0 22 * * 0'" in rootwf, '최상위 weekly-update.yml 사본에도 같은 cron')

    print('== 4. 정적 페이지 %d장 (검색 노출) ==' % len(cats))
    missing, no_canon, no_og = [], 0, 0
    for c in cats:
        p = ROOT / 'c' / c['key'] / 'index.html'
        if not p.exists():
            missing.append(c['key'])
            continue
        t = p.read_text(encoding='utf-8')
        if 'rel="canonical"' not in t or ('/c/%s/' % c['key']) not in t:
            no_canon += 1
        if 'og:image' not in t:
            no_og += 1
    check(not missing, 'c/{key}/index.html %d장 모두 존재' % len(cats) if not missing else '누락: %s' % missing[:5])
    check(no_canon == 0, 'canonical 누락 %d건' % no_canon)
    check(no_og == 0, 'og:image 누락 %d건' % no_og)

    print('== 5. sitemap · robots · feed · ics ==')
    sm = read('sitemap.xml')
    locs = re.findall(r'<loc>([^<]+)</loc>', sm)
    check(len(locs) == len(cats) + 1, 'sitemap URL %d개 (색인 1 + 자리 %d)' % (len(locs), len(cats)))
    check('Sitemap: ' + SITE + '/sitemap.xml' in read('robots.txt'), 'robots.txt 에 Sitemap')
    try:
        root = ET.fromstring(read('feed.xml'))
        items = root.findall('./channel/item')
        check(len(items) >= 4, 'feed.xml 파싱 OK · item %d개' % len(items))
        check(root.find('./channel/link') is not None and root.find('./channel/title') is not None, 'feed.xml 채널 정보')
    except ET.ParseError as ex:
        bad('feed.xml XML 오류: %s' % ex)
    ics = read('edition-checkin.ics')
    check('BEGIN:VCALENDAR' in ics and 'RRULE:FREQ=WEEKLY' in ics and 'END:VCALENDAR' in ics, 'edition-checkin.ics 반복 일정')

    print('== 6. 색인 페이지 메타 ==')
    idx = read('index.html')
    for needle, label in [('rel="canonical"', 'canonical'), ('og:image', 'og:image'), ('application/rss+xml', 'RSS 대체 링크'),
                          ('application/ld+json', '구조화 데이터'), ('app.js?v=8', 'app.js 로드'), ('style.css?v=8', 'style.css 로드'),
                          ('id="radarnote"', '첫 화면 대표 결과 안내'), ('누구를 위한 서비스인가', '사용자 정의'),
                          ('class="wcard preview"', '첫 HTML에 정적 생성된 대표 레이더 결과'),
                          ('genrank.com/ko-kr/e/', '첫 HTML에 GenRank 브랜드 페이지 링크'),
                          ('genrank.com/ko-kr/c/', '첫 HTML에 GenRank 카테고리 링크'),
                          ('class="wsteps"', '첫 HTML에 결과→할 일 단계'), ('<ol class="stories"', '스토리 목록')]:
        check(needle in idx, 'index.html ' + label)
    check('class="dcard"' in idx, 'index.html 첫 HTML에 예시 맞대결 카드')
    js = read('app.js')
    for needle, label in [('response.ok', 'app.js response.ok 검사'), ('try', 'app.js try/catch'), ('catch', 'app.js catch'),
                          ('다시 시도', 'app.js 재시도 버튼'), ('localStorage', 'app.js 지난 방문 스냅샷'),
                          ('AbortController', 'app.js 느린 응답 타임아웃(AbortController)'), ("'slow'", 'app.js 느린 응답 안내 상태'),
                          ('genrankCatUrl', 'app.js GenRank 카테고리 원문 링크 함수'), ('/ko-kr/e/', 'app.js GenRank 브랜드 페이지 링크'),
                          ('nextStepsHTML', 'app.js 결과→할 일 단계'), ('previewBrands', 'app.js 핀 전 대표 결과 렌더'),
                          ('data-sharebrand', 'app.js 레이더 공유 링크')]:
        check(needle in js, label)

    print('== 7. 문서·휴대폰 화면 자료 ==')
    rd = read('README.md')
    check('## 실행 방법' in rd, 'README 실행 방법 절')
    check('screenshots/' in rd and (ROOT / 'screenshots').is_dir(), 'README 휴대폰 화면 증빙 이미지 참조')
    check('0 22 * * 0' in rd, 'README 자동 갱신 일정(cron) 명시')
    check('0 22 * * 0' in read('genrank_api.py'), 'genrank_api.py 머리말에 주간 일정 명시')

    print('== 8. 비밀키 노출 검사 ==')
    leaked = []
    pat = re.compile(r'grk_[A-Za-z0-9]{8,}|Bearer\s+[A-Za-z0-9._-]{20,}')
    for p in ROOT.rglob('*'):
        if not p.is_file():
            continue
        rel = p.relative_to(ROOT).parts
        if rel and (rel[0] in ('.git', 'node_modules') or p.name == '.env' or p.suffix in ('.png', '.jpg', '.mp4', '.zip')):
            continue
        if p.suffix not in ('.py', '.js', '.html', '.md', '.json', '.xml', '.txt', '.ics', '.css', '.yml', '.yaml'):
            continue
        try:
            t = p.read_text(encoding='utf-8', errors='ignore')
        except Exception:  # noqa: BLE001
            continue
        if pat.search(t):
            leaked.append(str(p.relative_to(ROOT)))
    check(not leaked, '저장소 파일에 API 키 패턴 없음' if not leaked else '키 노출 의심: %s' % leaked[:5])

    return finish()


def finish():
    print('\n결과: 통과 %d · 실패 %d' % (len(oks), len(fails)))
    if fails:
        print('실패 항목:')
        for f in fails:
            print(' -', f)
        sys.exit(1)
    print('ALL CHECKS PASSED')


if __name__ == '__main__':
    main()
