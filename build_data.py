#!/usr/bin/env python3
"""GenRank.com 원응답(data/raw/h_{key}.json)을 읽어 v5 데이터를 만든다.

입력  data/categories.json  (GET /categories?language=ko 응답)
      data/raw/h_{key}.json (GET /categories/{key}/history?language=ko&weeks=26&top=10 응답 281개)
출력  data/journal.json   281개 자리의 1위·2위 타임라인·교체·재위 (색인 카드와 /c/{key}/ 정적 페이지가 읽음)
      data/brands.json    '내 브랜드 레이더' 색인 — 브랜드가 상위 10위 안에 든 모든 자리의 현재 순위·점수·4주 추이
      data/dispatch.json  '이번 주 자리 교체 통신' 5꼭지 + 이번 주 새 주인 목록 (index.html·feed.xml이 읽음)

안정성: 원응답이 없거나 JSON이 깨졌거나 자리가 너무 적으면(10개 미만) 기존 파일을 그대로 두고
        종료 코드 1로 멈춘다. 일부 파일이 깨진 경우에는 그 파일만 건너뛰고 경고를 남긴다.
"""
import collections
import datetime
import glob
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
DATA = ROOT / 'data'
RAW = DATA / 'raw'
MIN_CATEGORIES = 10


def log(msg):
    print('[build_data]', msg, flush=True)


def die(msg):
    print('[build_data] ERROR:', msg, file=sys.stderr, flush=True)
    sys.exit(1)


def load_json(path):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        die('필요한 파일이 없습니다: ' + str(path.relative_to(ROOT)))
    except json.JSONDecodeError as e:
        die('JSON을 읽지 못했습니다: %s — %s' % (path.name, e))


def write_json(name, obj):
    """임시 파일에 쓰고 바꿔치기해서, 쓰는 도중 끊겨도 기존 파일이 깨지지 않게 한다."""
    target = DATA / name
    tmp = DATA / (name + '.tmp')
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False)
    tmp.replace(target)


def main():
    cats_doc = load_json(DATA / 'categories.json')
    cats_meta = {c['key']: c for c in cats_doc.get('categories', [])}
    if not cats_meta:
        die('categories.json에 categories가 비어 있습니다.')

    files = sorted(glob.glob(str(RAW / 'h_*.json')))
    if not files:
        die('data/raw/h_*.json 이 없습니다. 먼저 genrank_api.py로 이력을 받아 주세요.')

    records = {}
    skipped = []
    for path in files:
        try:
            j = json.load(open(path, encoding='utf-8'))
        except Exception as e:  # noqa: BLE001 — 깨진 파일 하나가 전체 빌드를 막지 않게
            skipped.append((pathlib.Path(path).name, repr(e)[:80]))
            continue
        weeks = [w for w in j.get('weeks', []) if str(w.get('methodology_version', '')).startswith('7')]
        wk = [w['week_start'] for w in weeks]
        ents = {e['id']: e for e in j.get('entities', [])}
        byw = collections.defaultdict(dict)
        for p in j.get('points', []):
            byw[p['week_start']][p['rank']] = p
        series = []
        for i, w in enumerate(wk):
            first, second = byw[w].get(1), byw[w].get(2)

            def ent(p):
                if not p:
                    return None
                e = ents.get(p['entity_id'], {})
                return {'id': p['entity_id'], 'name': e.get('name') or e.get('slug') or '?',
                        'slug': e.get('slug'), 'score': round(p['score'], 1)}

            series.append({'week': w, 'mv': str(weeks[i].get('methodology_version')),
                           'first': ent(first), 'second': ent(second)})
        records[j['category']['key']] = {'key': j['category']['key'], 'name': j['category'].get('name_ko') or j['category']['key'],
                                         'series': series, 'raw': j, 'wk': wk, 'ents': ents, 'byw': byw}

    if skipped:
        for n, e in skipped:
            log('건너뜀(깨진 원응답): %s — %s' % (n, e))

    out = []
    brand_cats = collections.defaultdict(list)
    all_weeks = []
    for k, r in records.items():
        s = r['series']
        if len(s) < 2 or not any(x['first'] for x in s):
            continue
        if len(s) > len(all_weeks):
            all_weeks = [x['week'] for x in s]
        cur = s[-1]['first']
        if not cur:
            continue
        streak = 0
        for x in reversed(s):
            if x['first'] and x['first']['id'] == cur['id']:
                streak += 1
            else:
                break
        times_leader = sum(1 for x in s if x['first'] and x['first']['id'] == cur['id'])
        runner = s[-1]['second']
        r_streak = 0
        if runner:
            for x in reversed(s):
                if x['second'] and x['second']['id'] == runner['id']:
                    r_streak += 1
                else:
                    break
        changes = []
        for i in range(1, len(s)):
            a, b = s[i - 1]['first'], s[i]['first']
            if a and b and a['id'] != b['id']:
                changes.append({'week': s[i]['week'], 'from': a['name'], 'to': b['name']})
        reigns = 1
        for i in range(1, len(s)):
            a, b = s[i - 1]['first'], s[i]['first']
            if a and b and a['id'] != b['id']:
                reigns += 1
        meta = cats_meta.get(k, {})
        parent_key = meta.get('parent_key')
        pname = cats_meta.get(parent_key, {}).get('name_ko', '') if parent_key else ''
        out.append({
            'key': k, 'name': r['name'], 'parent': pname, 'level': meta.get('level', 3),
            'questions': meta.get('questions', 0), 'brands': meta.get('brands', 0),
            'leader': {**cur, 'streak': streak, 'timesLeader': times_leader},
            'runner': ({**runner, 'streak': r_streak} if runner else None),
            'changes': changes,
            'reigns': reigns,
            'weeks': len(s),
            'firstWeek': s[0]['week'],
            'timeline': [{'w': x['week'], 'n': x['first']['name'] if x['first'] else None,
                          's': x['first']['score'] if x['first'] else None,
                          'n2': x['second']['name'] if x['second'] else None,
                          's2': x['second']['score'] if x['second'] else None} for x in s],
        })

        # ── 브랜드 레이더 색인: 이 자리에서 이번 주 상위 10위 안에 든 브랜드들 ──
        wk = r['wk']
        if not wk:
            continue
        latest = wk[-1]
        prev = wk[-2] if len(wk) > 1 else None
        by_eid = collections.defaultdict(lambda: {'rank': {}, 'score': {}})
        for w in wk:
            for rank, p in r['byw'][w].items():
                by_eid[p['entity_id']]['rank'][w] = rank
                by_eid[p['entity_id']]['score'][w] = round(p['score'], 1)
        lead_p = r['byw'][latest].get(1)
        sec_p = r['byw'][latest].get(2)
        lead_score = round(lead_p['score'], 1) if lead_p else None
        lead_name = (r['ents'].get(lead_p['entity_id'], {}).get('name') or '?') if lead_p else None

        def name_of(eid):
            e = r['ents'].get(eid, {})
            return e.get('name') or e.get('slug') or '?'

        for rank, p in sorted(r['byw'][latest].items()):
            if rank > 10:
                continue
            eid = p['entity_id']
            name = name_of(eid)
            score = round(p['score'], 1)
            pr = by_eid[eid]['rank'].get(prev) if prev else None
            ps = by_eid[eid]['score'].get(prev) if prev else None
            rec = {
                'categoryKey': k, 'category': r['name'], 'parent': pname,
                'brandSlug': r['ents'].get(eid, {}).get('slug'),
                'rank': rank, 'score': score,
                'prevRank': pr, 'prevScore': ps,
                'deltaRank': (pr - rank) if pr else None,
                'spark': [by_eid[eid]['score'].get(w) for w in wk],
                'ranks': [by_eid[eid]['rank'].get(w) for w in wk],
                'leader': lead_name, 'leaderStreak': streak, 'changes': len(changes),
            }
            if rank == 1:
                rec['aheadName'] = name_of(sec_p['entity_id']) if sec_p else None
                if sec_p:
                    rec['leadScore'] = round(lead_score - round(sec_p['score'], 1), 1)
                    rec['leadPct'] = round((lead_score - round(sec_p['score'], 1)) / lead_score * 100, 1)
            else:
                ahead_p = r['byw'][latest].get(rank - 1)
                rec['aheadName'] = name_of(ahead_p['entity_id']) if ahead_p else None
                if ahead_p and lead_score:
                    a_s = round(ahead_p['score'], 1)
                    rec['behindScore'] = round(a_s - score, 1)
                    rec['behindPct'] = round((a_s - score) / a_s * 100, 1)
            brand_cats[name].append(rec)

    if len(out) < MIN_CATEGORIES:
        die('유효한 자리가 %d개뿐입니다(최소 %d개). 기존 데이터를 보존하고 멈춥니다.' % (len(out), MIN_CATEGORIES))

    edition = max(x['timeline'][-1]['w'] for x in out)
    total_changes = sum(len(x['changes']) for x in out)
    total_reign_weeks = sum(x['weeks'] for x in out)
    total_reigns = sum(x['reigns'] for x in out)
    journal = {
        'generatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'edition': edition,
        'weeks': max(x['weeks'] for x in out),
        'editionsAll': all_weeks,
        'source': 'GenRank.com',
        'totalCategories': len(out),
        'totalChanges': total_changes,
        'avgReignWeeks': round(total_reign_weeks / total_reigns, 2) if total_reigns else 0,
        'steadyCount': sum(1 for x in out if not x['changes']),
        'categories': sorted(out, key=lambda x: x['key']),
    }
    write_json('journal.json', journal)

    brands = {}
    for name, recs in brand_cats.items():
        recs.sort(key=lambda r: (0 if r['rank'] == 1 else 1, r['rank'], -r['score']))
        # 브랜드의 GenRank.com 엔티티 페이지(/ko-kr/e/{slug}) 링크에 쓰는 slug. 원응답 entities에서 그대로 옮긴다.
        slug = next((x.get('brandSlug') for x in recs if x.get('brandSlug')), None)
        brands[name] = {'name': name, 'slug': slug, 'firsts': sum(1 for r in recs if r['rank'] == 1),
                        'count': len(recs), 'cats': recs}
    brands_doc = {'edition': edition, 'editions': all_weeks, 'source': 'GenRank.com',
                  'note': '이번 주 에디션에서 각 자리 상위 10위 안에 든 브랜드만 색인합니다.',
                  'totalBrands': len(brands), 'brands': brands}
    write_json('brands.json', brands_doc)

    dispatch = build_dispatch(journal)
    write_json('dispatch.json', dispatch)

    log('자리 %d · 교체 %d · 4주 내내 그대로 %d · 브랜드 %d · 통신 %d꼭지 · 에디션 %s'
        % (len(out), total_changes, journal['steadyCount'], len(brands), len(dispatch['stories']), edition))


# ───────────────────────── 이번 주 자리 교체 통신 ─────────────────────────
def mmdd(w):
    return w[5:7] + '.' + w[8:10] if w else ''


def fmt(x):
    return ('%.1f' % x).rstrip('0').rstrip('.') if isinstance(x, (int, float)) else str(x)


def _batchim(w):
    """받침이 있는지(조사 선택용). 한글 음절만 판단하고, 괄호·영문·숫자로 끝나면 받침 없음으로 본다."""
    s = str(w).strip()
    if not s:
        return False
    ch = s[-1]
    code = ord(ch)
    return 0xAC00 <= code <= 0xD7A3 and (code - 0xAC00) % 28 != 0


def josa(word, pair):
    """josa('오징어 게임', '은는') → '은'. pair: 은는 / 이가 / 을를 / 과와."""
    with_b, without_b = pair[0], pair[1]
    return str(word) + (with_b if _batchim(word) else without_b)


def build_dispatch(journal):
    ed = journal['edition']
    cats = journal['categories']
    used = set()
    stories = []

    def pick(cands, key):
        cands = [c for c in cands if c['key'] not in used]
        if not cands:
            return None
        c = sorted(cands, key=key)[0]
        used.add(c['key'])
        return c

    def add(kicker, title, body, c, duel=None):
        stories.append({'kicker': kicker, 'title': title, 'body': body, 'catKey': c['key'], 'catName': c['name'],
                        'parent': c.get('parent', ''), 'duel': duel or [c['timeline'][-1]['n'], c['timeline'][-1]['n2']]})

    new_this_week = [c for c in cats if c['changes'] and c['changes'][-1]['week'] == ed]

    def prior_streak(c, name):
        """이번 주 직전까지 name이 1위를 지킨 연속 에디션 수."""
        n = 0
        for x in reversed(c['timeline'][:-1]):
            if x['n'] == name:
                n += 1
            else:
                break
        return n

    # 1) 최대 역전 — 이번 주 새 1위 중 점수 상승폭이 가장 컸던 자리
    swings = []
    for c in new_this_week:
        t, p = c['timeline'][-1], c['timeline'][-2]
        new_n, old_n = t['n'], c['changes'][-1]['from']
        new_prev = p['s'] if p['n'] == new_n else (p['s2'] if p['n2'] == new_n else None)
        old_prev = p['s'] if p['n'] == old_n else None
        old_now = t['s2'] if t['n2'] == old_n else None
        if new_prev is None or old_prev is None or old_now is None or not t['s']:
            continue
        swing = (t['s'] - new_prev) - (old_now - old_prev)
        swings.append((swing, c, new_prev, old_prev, old_now))
    if swings:
        swing, c, new_prev, old_prev, old_now = sorted(swings, key=lambda x: -x[0])[0]
        used.add(c['key'])
        t = c['timeline'][-1]
        old_streak = prior_streak(c, c['changes'][-1]['from'])
        add('최대 역전',
            '%s, 한 주 만에 %s에서 %s로 — %s 밀어냈다' % (t['n'], fmt(new_prev), fmt(t['s']), josa(c['changes'][-1]['from'], '을를')),
            '지난 에디션에 %s점이던 %s 이번 주 %s점으로 %s점 올랐고, %d개 에디션 연속 1위였던 %s는 지난주 %s점에서 이번 주 %s점이 됐다. 이번 주 1·2위 점수 차 %s점. 이번 주 주인이 바뀐 %d곳 중 가장 큰 폭의 뒤집기다.'
            % (fmt(new_prev), josa(t['n'], '이가'), fmt(t['s']), fmt(t['s'] - new_prev), max(1, old_streak), c['changes'][-1]['from'], fmt(old_prev), fmt(old_now), fmt(t['s'] - t['s2']), len(new_this_week)),
            c)

    # 2) 한 끗 차 — 1·2위 차이가 가장 작은 자리
    close = [c for c in cats if c['timeline'][-1]['s2'] and c['timeline'][-1]['s']]
    if close:
        c = pick(close, lambda c: c['timeline'][-1]['s'] - c['timeline'][-1]['s2'])
        if c:
            t = c['timeline'][-1]
            diff = t['s'] - t['s2']
            pct = diff / t['s'] * 100
            hist = ' '.join('%s %s' % (mmdd(x['w']), x['s']) for x in c['timeline'])
            add('한 끗 차',
                '%s %s vs %s %s — %s점(%s%%) 차' % (c['name'], t['n'], t['n2'], fmt(t['s2']), fmt(diff), ('%.1f' % pct)),
                '%s는 이번 주 이 자리 1위 %s는 %s점, 2위 %s는 %s점. 4개 에디션 1위 점수는 %s였다. 다음 주에 %s %s 넘어서도 전혀 이상하지 않다.'
                % (c['name'], t['n'], fmt(t['s']), t['n2'], fmt(t['s2']), hist, josa(t['n2'], '이가'), josa(t['n'], '을를')),
                c, [t['n'], t['n2']])

    # 3) 첫 1위 — 방법론 v7 네 에디션 중 처음으로 1위에 오른 브랜드가 오래 버틴 왕을 꺾은 자리
    firsts = []
    for c in new_this_week:
        old_n = c['changes'][-1]['from']
        if any(x['n'] == c['leader']['name'] for x in c['timeline'][:-1]):
            continue
        old_streak = 0
        for x in reversed(c['timeline'][:-1]):
            if x['n'] == old_n:
                old_streak += 1
            else:
                break
        firsts.append((old_streak, c, old_n))
    if firsts:
        old_streak, c, old_n = sorted(firsts, key=lambda x: (-x[0], x[1]['name']))[0]
        used.add(c['key'])
        t = c['timeline'][-1]
        if old_streak >= 2:
            add('첫 1위',
                '%d개 에디션 연속 1위 %s, %s에 자리를 내줬다' % (old_streak, old_n, t['n']),
                '%s 방법론 v7 네 에디션 중 처음으로 이 자리 1위에 올랐다. %s %d개 에디션 연속 1위였지만 이번 주 2위(%s점)로 밀려났고, 새 1위 %s의 점수는 %s점이다. 이번 주 새 1위 %d곳 가운데 %d곳은 방법론 v7에서 처음 1위에 오른 브랜드다.'
                % (josa(t['n'], '은는'), josa(old_n, '은는'), old_streak, fmt(t['s2']), t['n'], fmt(t['s']), len(new_this_week), len(firsts)),
                c, [t['n'], t['n2']])
        else:
            add('첫 1위',
                '%s, 이 자리에서 처음으로 1위' % t['n'],
                '%s 방법론 v7 네 에디션 중 처음으로 이 자리 1위에 올랐다. 직전 1위 %s %s 제치고 %s점으로 올라섰다. 이번 주 새 1위 %d곳 가운데 %d곳은 방법론 v7에서 처음 1위에 오른 브랜드다.'
                % (josa(t['n'], '은는'), old_n, josa(old_n, '을를'), fmt(t['s']), len(new_this_week), len(firsts)),
                c, [t['n'], t['n2']])

    # 4) 4주 독주 — 한 번도 바뀌지 않고 가장 넉넉하게 앞선 자리
    steady = [c for c in cats if not c['changes'] and c['timeline'][-1]['s2'] and c['timeline'][-1]['s']]
    if steady:
        c = pick(steady, lambda c: -((c['timeline'][-1]['s'] - c['timeline'][-1]['s2']) / c['timeline'][-1]['s']))
        if c:
            t = c['timeline'][-1]
            pct = (t['s'] - t['s2']) / t['s'] * 100
            add('4주 독주',
                '%s, 4개 에디션 내내 1위… 2위와 %s점(%s%%) 차' % (t['n'], fmt(t['s'] - t['s2']), ('%.0f' % pct)),
                '이 자리는 12.06부터 12.27까지 네 번의 에디션에서 1위가 한 번도 바뀌지 않았다. 이번 주 %s %s점, 2위 %s는 %s점이다. 281개 자리 중 %d곳(%.0f%%)이 이렇게 4주 내내 같은 주인을 지켰다.'
                % (josa(t['n'], '은는'), fmt(t['s']), t['n2'], fmt(t['s2']), journal['steadyCount'], journal['steadyCount'] / journal['totalCategories'] * 100),
                c, [t['n'], t['n2']])

    # 5) 세 번 갈린 자리 — 가장 변덕스러운 자리 (되돌아온 주인이 있으면 그 자리)
    hot = [c for c in cats if len(c['changes']) >= 3]
    if hot:
        returning = [c for c in hot if c['changes'][-1]['to'] == c['timeline'][0]['n']]
        c = pick(returning or hot, lambda c: c['name'])
        if c:
            chain = ' → '.join([c['timeline'][0]['n']] + [x['to'] for x in c['changes']])
            t = c['timeline'][-1]
            add('세 번 갈린 자리',
                '%s: 4개 에디션에서 주인이 세 번 바뀌었다' % c['name'],
                '이 자리의 1위는 %s 이렇게 흘렀다. 이번 주 주인은 %s(%s점)이고 2위는 %s(%s점). 4개 에디션 동안 세 번 이상 주인이 바뀐 자리는 모두 %d곳이다.'
                % (chain, t['n'], fmt(t['s']), t['n2'] or '–', fmt(t['s2']) if t['s2'] else '–', len(hot)),
                c, [t['n'], t['n2']])

    new_list = [{'key': c['key'], 'name': c['name'], 'parent': c.get('parent', ''),
                 'from': c['changes'][-1]['from'], 'to': c['changes'][-1]['to']} for c in new_this_week]
    new_list.sort(key=lambda x: x['name'])
    # 첫 화면(핀하기 전)에 먼저 보여 줄 이번 주 대표 브랜드 — 각 꼭지의 주인공(1위) 브랜드
    preview = []
    for s in stories:
        names = s.get('duel') or []
        if names and names[0] and names[0] not in preview:
            preview.append(names[0])
    return {
        'edition': ed,
        'stories': stories,
        'previewBrands': preview[:4],
        'newThisWeek': new_list,
        'newCount': len(new_list),
    }


if __name__ == '__main__':
    main()
