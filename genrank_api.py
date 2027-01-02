#!/usr/bin/env python3
"""GenRank.com 공개 API v2 호출 코드 (저장소 최상단).

1) GET https://www.genrank.com/api/v2/categories?language=ko
2) GET https://www.genrank.com/api/v2/categories/{key}/history?language=ko&weeks=26&top=10

받은 응답을 data/categories.json, data/raw/h_{key}.json 으로 저장한다.
이 스크립트가 받은 응답만으로 data/journal.json(사이트와 281개 정적 페이지의 모든 숫자)이 만들어진다.
API 키는 환경변수 GENRANK_API_KEY 에서만 읽는다 (저장소·브라우저에 넣지 않음).

실행:  GENRANK_API_KEY=grk_... python genrank_api.py [--update]

자동 갱신 일정: .github/workflows/weekly-update.yml 의 schedule.cron = '0 22 * * 0'
           (= 매주 월요일 07:00 KST, 일요일 00:00 KST에 열리는 새 주간 에디션을 받아온다.)
           워크플로가 이 스크립트의 --update → build_data.py → build_pages.py → verify.py 순서로 돌린다.
           같은 내용의 사본이 저장소 최상위 weekly-update.yml 에도 있어 파일 목록에서 바로 보인다.
"""
import json, os, sys, time, urllib.parse, urllib.request

API_KEY = os.environ.get('GENRANK_API_KEY', '')
if not API_KEY:
    sys.exit('GENRANK_API_KEY environment variable is required (https://www.genrank.com/api-key).')

API_BASE = 'https://www.genrank.com/api/v2'
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'data', 'raw')
UPDATE = '--update' in sys.argv


def genrank_get(path, params):
    """GenRank.com API v2 GET (Bearer 키, language=ko)."""
    url = API_BASE + path + '?' + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={
        'Authorization': 'Bearer ' + API_KEY,
        'User-Agent': 'first-place-journal/1.0',
    })
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                return json.loads(res.read().decode('utf-8'))
        except Exception as e:                      # noqa: BLE001
            print('retry', path, repr(e)[:120], flush=True)
            time.sleep(5)
    raise SystemExit('GenRank.com API request failed: ' + path)


def main():
    os.makedirs(RAW, exist_ok=True)
    cats_path = os.path.join(HERE, 'data', 'categories.json')
    if UPDATE or not os.path.exists(cats_path):
        cats = genrank_get('/categories', {'language': 'ko'})        # <- API call 1
        json.dump(cats, open(cats_path, 'w'), ensure_ascii=False)
    cats = json.load(open(cats_path))['categories']
    keys = [c['key'] for c in cats
            if c['level'] >= 2 and c['questions'] > 0 and (c['level'] == 2 or c['questions'] >= 8)]
    print('categories to fetch:', len(keys), flush=True)
    for k in keys:
        out = os.path.join(RAW, 'h_' + k + '.json')
        if os.path.exists(out) and os.path.getsize(out) > 200 and not UPDATE:
            continue
        hist = genrank_get('/categories/' + urllib.parse.quote(k) + '/history',   # <- API call 2
                           {'language': 'ko', 'weeks': 26, 'top': 10})
        json.dump(hist, open(out, 'w'), ensure_ascii=False)
        time.sleep(2.0)   # 30 requests / minute limit
    print('saved. next: python build_data.py && python build_pages.py')


if __name__ == '__main__':
    main()
