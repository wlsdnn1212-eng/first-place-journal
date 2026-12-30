import json, glob, collections, datetime

import pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
cats_meta = {c['key']: c for c in json.load(open(ROOT/'data'/'categories.json'))['categories']}
records = {}
for f in sorted(glob.glob(str(ROOT/'data'/'raw'/'h_*.json'))):
    j = json.load(open(f))
    k = j['category']['key']
    weeks = [w for w in j['weeks'] if str(w['methodology_version']).startswith('7')]
    wk = [w['week_start'] for w in weeks]
    mv = [w['methodology_version'] for w in weeks]
    ents = {e['id']: e for e in j['entities']}
    byw = collections.defaultdict(dict)
    for p in j['points']:
        byw[p['week_start']][p['rank']] = p
    series = []
    for i, w in enumerate(wk):
        first = byw[w].get(1)
        second = byw[w].get(2)
        def ent(p):
            if not p: return None
            e = ents.get(p['entity_id'], {})
            return {'id': p['entity_id'], 'name': e.get('name') or e.get('slug') or '?', 'slug': e.get('slug'), 'score': round(p['score'], 1)}
        series.append({'week': w, 'mv': mv[i], 'first': ent(first), 'second': ent(second)})
    records[k] = {'key': k, 'name': j['category']['name_ko'], 'series': series}

# Keep only contiguous run from the last methodology change for reign stats
out = []
total_changes = 0
total_reign_weeks = 0
total_reigns = 0
for k, r in records.items():
    s = r['series']
    if len(s) < 2 or not any(x['first'] for x in s):
        continue
    if len(s) < 2: continue
    # current leader streak
    cur = s[-1]['first']
    if not cur: continue
    streak = 0
    for x in reversed(s):
        if x['first'] and x['first']['id'] == cur['id']: streak += 1
        else: break
    times_leader = sum(1 for x in s if x['first'] and x['first']['id'] == cur['id'])
    # runner (rank 2 latest) streak
    runner = s[-1]['second']
    r_streak = 0
    if runner:
        for x in reversed(s):
            if x['second'] and x['second']['id'] == runner['id']: r_streak += 1
            else: break
    changes = []
    for i in range(1, len(s)):
        a, b = s[i-1]['first'], s[i]['first']
        if a and b and a['id'] != b['id']:
            changes.append({'week': s[i]['week'], 'from': a['name'], 'to': b['name']})
    # reigns
    reigns = 1
    for i in range(1, len(s)):
        a, b = s[i-1]['first'], s[i]['first']
        if a and b and a['id'] != b['id']: reigns += 1
    total_changes += len(changes)
    total_reign_weeks += len(s)
    total_reigns += reigns
    meta = cats_meta.get(k, {})
    parent = meta.get('parent_key')
    pname = cats_meta.get(parent, {}).get('name_ko', '') if parent else ''
    top_leader_name = max(collections.Counter(x['first']['name'] for x in s if x['first']).items(), key=lambda t: t[1])
    out.append({
        'key': k, 'name': r['name'], 'parent': pname, 'level': meta.get('level', 3),
        'questions': meta.get('questions', 0), 'brands': meta.get('brands', 0),
        'leader': {**cur, 'streak': streak, 'timesLeader': times_leader},
        'runner': ({**runner, 'streak': r_streak} if runner else None),
        'changes': changes,
        'reigns': reigns,
        'weeks': len(s),
        'firstWeek': s[0]['week'],
        'timeline': [{'w': x['week'], 'n': x['first']['name'] if x['first'] else None, 's': x['first']['score'] if x['first'] else None,
                      'n2': x['second']['name'] if x['second'] else None, 's2': x['second']['score'] if x['second'] else None} for x in s],
    })

data = {
    'generatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'edition': max(x['timeline'][-1]['w'] for x in out),
    'weeks': max(x['weeks'] for x in out),
    'source': 'GenRank.com',
    'totalCategories': len(out),
    'totalChanges': total_changes,
    'avgReignWeeks': round(total_reign_weeks / total_reigns, 2) if total_reigns else 0,
    'steadyCount': sum(1 for x in out if not x['changes']),
    'categories': out,
}
json.dump(data, open(ROOT/'data'/'journal.json', 'w'), ensure_ascii=False)
import shutil
os.makedirs(ROOT/'web'/'data', exist_ok=True) if False else None
print('categories', len(out), 'changes', total_changes, 'avg reign', data['avgReignWeeks'], 'steady(no change)', data['steadyCount'])
print('max weeks', max(x['weeks'] for x in out), 'edition', data['edition'])
# sanity peek
for x in sorted(out, key=lambda x: -x['leader']['streak'])[:6]:
    print(x['name'], x['leader']['name'], x['leader']['streak'], x['weeks'], 'Q', x['questions'])
for x in sorted(out, key=lambda x: -len(x['changes']))[:6]:
    print('CHG', x['name'], len(x['changes']), '->', x['leader']['name'])
