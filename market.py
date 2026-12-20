"""Job Bank open data. Count historical location records, never vacancies."""
import csv, datetime, io, json, sys, urllib.request
from pathlib import Path
API='https://open.canada.ca/data/api/3/action/package_show?id=ea639e28-c0fc-48bf-b5dd-b8899bd43072'
CODES={'仓库':'75101 14400 14401 14403','餐饮':'63200 62200 65201 65200 62020','零售':'64100 65100 65102 62010','行政':'13100 13110 14101 14100'}
def get(url):
    if not url.startswith('https://open.canada.ca/'): raise ValueError(url)
    return urllib.request.urlopen(url,timeout=110).read()
def refresh():
    local=len(sys.argv)>1
    data=json.loads(Path(sys.argv[1]).read_bytes() if local else get(API))
    months={}
    for r in data['result']['resources']:
        name=(r.get('name_translated') or {}).get('en') or r['name']
        if '-en-' not in r['url'] or not r['url'].endswith('.csv'):continue
        try: month=datetime.datetime.strptime(' '.join(name.split()[:2]),'%B %Y').strftime('%Y-%m')
        except ValueError:continue
        months[month]=r['url']
    month=max(months)
    url=months[month]
    dest=Path('market.json')
    if not local and dest.exists() and json.loads(dest.read_text())['month']>=month:return
    raw=Path(sys.argv[2]).read_bytes() if local else get(url)
    text=raw.decode('utf-16' if raw[:2] in [b'\xff\xfe',b'\xfe\xff'] else 'utf-8-sig')
    rows=csv.DictReader(io.StringIO(text),delimiter='\t' if '\t' in text.splitlines()[0] else ',')
    ids={k:set() for k in CODES}
    for r in rows:
        if r['City'] not in ('Montréal','Montreal') or r['Province/Territory'] not in ('Quebec','Québec'):continue
        if r['First Posting Date'].replace('/','-')[:7]!=month:continue
        for key,codes in CODES.items():
            if r['NOC21 Code'] in codes.split():ids[key].add(r['WIC Job Location Snapshot ID'])
    counts={k:len(v) for k,v in ids.items()}
    if not sum(counts.values()):raise ValueError('No matching records')
    dest.write_text(json.dumps(dict(month=month,counts=counts),ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':refresh()
