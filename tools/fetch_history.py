#!/usr/bin/env python3
"""GenRank.com 공개 API v2에서 카테고리별 주간 기록(/categories/{key}/history)을 받아 data/raw/에 저장한다.

사용:
    export GENRANK_API_KEY=grk_...        # https://www.genrank.com/api-key 에서 발급
    python tools/fetch_history.py         # 처음 한 번: categories.json 만들고, 카테고리별 history 받기
    python tools/fetch_history.py --update  # 다음 주 에디션이 나온 뒤: 같은 파일을 최신 내용으로 덮어씀

이 스크립트는 GenRank.com만 호출한다. API 키는 환경변수에서만 읽고, 저장소·화면에 쓰지 않는다.
"""
import json, os, sys, time, urllib.parse, urllib.request

KEY = os.environ.get('GENRANK_API_KEY')
if not KEY:
    sys.exit('GENRANK_API_KEY 환경변수가 필요합니다 (https://www.genrank.com/api-key).')
BASE = 'https://www.genrank.com/api/v2'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'data', 'raw')
UPDATE = '--update' in sys.argv

def get(path, params=None):
    url = BASE + path + ('?' + urllib.parse.urlencode(params) if params else '')
    req = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + KEY, 'User-Agent': 'first-place-journal/1.0'})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:
            print('  retry', path, repr(e)[:120], flush=True)
            time.sleep(5)
    raise SystemExit('failed: ' + path)

def main():
    os.makedirs(RAW, exist_ok=True)
    cats_path = os.path.join(ROOT, 'data', 'categories.json')
    if UPDATE or not os.path.exists(cats_path):
        cats = get('/categories', {'language': 'ko'})
        json.dump(cats, open(cats_path, 'w'), ensure_ascii=False)
        print('categories', len(cats['categories']))
    cats = json.load(open(cats_path))['categories']
    # 질문이 있는 2·3단계 카테고리 중 질문 8개 이상(2단계는 전부) → 281곳
    keys = [c['key'] for c in cats if c['level'] >= 2 and c['questions'] > 0 and (c['level'] == 2 or c['questions'] >= 8)]
    print('targets', len(keys), flush=True)
    for i, k in enumerate(keys):
        out = os.path.join(RAW, 'h_' + k + '.json')
        if os.path.exists(out) and os.path.getsize(out) > 200 and not UPDATE:
            continue
        data = get('/categories/' + urllib.parse.quote(k) + '/history', {'language': 'ko', 'weeks': 26, 'top': 10})
        json.dump(data, open(out, 'w'), ensure_ascii=False)
        if (i + 1) % 20 == 0:
            print('progress', i + 1, '/', len(keys), flush=True)
        time.sleep(2.0)   # 분당 30건 한도
    print('DONE. 이제 python tools/build_data.py 를 실행하세요.')

if __name__ == '__main__':
    main()
