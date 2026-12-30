import json, os, sys, time, urllib.request, urllib.parse
KEY=open('.env').read().split('=',1)[1].strip()
keys=[l.strip() for l in open(sys.argv[1]) if l.strip()]
todo=[k for k in keys if not (os.path.exists(f"data/raw/h_{k}.json") and os.path.getsize(f"data/raw/h_{k}.json")>200)]
print('todo',len(todo),flush=True)
for i,k in enumerate(todo):
    url=f"https://www.genrank.com/api/v2/categories/{urllib.parse.quote(k)}/history?language=ko&weeks=26&top=10"
    req=urllib.request.Request(url, headers={'Authorization':'Bearer '+KEY,'User-Agent':'GenRankContestBuilder/1.0'})
    for a in range(3):
        try:
            with urllib.request.urlopen(req, timeout=20) as r: body=r.read()
            open(f"data/raw/h_{k}.json",'wb').write(body); break
        except Exception as e:
            print('ERR',k,repr(e)[:100],flush=True); time.sleep(4)
    if (i+1)%15==0: print('progress',i+1,'/',len(todo),flush=True)
    time.sleep(2.0)
print('DONE',flush=True)
