"""Collect public business websites as unverified leads, never as job listings."""
import datetime as dt, json, re
from ipaddress import ip_address
from pathlib import Path
from urllib import parse, request
from zoneinfo import ZoneInfo
from check_links import client, ua
from discover import sources

ENDPOINT='https://overpass.private.coffee/api/interpreter'
BBOX='45.37,-73.88,45.72,-73.33'
QUERY=f"""[out:json][timeout:15];(
 nwr["name"]["website"]["amenity"~"^(restaurant|cafe)$"]["cuisine"~"chinese|asian|korean|japanese|thai|vietnamese|sushi"]({BBOX});
 nwr["name"]["website"]["shop"="supermarket"]({BBOX});
 nwr["name"]["website"]["office"~"^(accountant|logistics)$"]({BBOX});
);out tags 200;"""
BLOCK=['facebook.com','instagram.com','linkedin.com','indeed.com','indeed.ca','jobs.ca','linktr.ee','google.com','maps.app.goo.gl','bit.ly','yelp.ca','yellowpages.ca','doordash.com','ubereats.com','tripadvisor.ca','foodora.ca','jobbank.gc.ca']
def is_subdomain(host,domain):return host==domain or host.endswith('.'+domain)
def hostname(s):
    try:
        u=parse.urlsplit(s.strip())
        if u.scheme not in ('http','https') or u.username or u.password or u.port:return
        h=(u.hostname or '').strip('.').lower().removeprefix('www.').encode('idna').decode('ascii')
        if not re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}',h):return
        try:ip_address(h);return
        except ValueError:pass
        return h
    except (TypeError,ValueError,UnicodeError,AttributeError):return
def shortlist(payload, known):
    out={}
    known={x.lower().removeprefix('www.') for x in known}
    for row in payload['elements']:
        tags=row.get('tags',{})
        h=hostname(tags.get('website',''))
        name=' '.join(tags.get('name','').split())[:100]
        if not h or not name or any(is_subdomain(h,x) or is_subdomain(x,h) for x in known) or any(is_subdomain(h,x) for x in BLOCK):continue
        category=('亚洲餐饮' if tags.get('amenity') in ('restaurant','cafe') else '超市零售' if tags.get('shop')=='supermarket' else '簿记会计' if tags.get('office')=='accountant' else '仓储物流' if tags.get('office')=='logistics' else None)
        if not category:continue
        out.setdefault(h,dict(employer=name,category=category,website='https://'+h+'/',status='review'))
    return sorted(out.values(),key=lambda x:(x['category'],x['employer'].casefold(),x['website']))[:80]
def run():
    p=Path('source-review')
    p.mkdir(exist_ok=True)
    now=dt.datetime.now(ZoneInfo('America/Toronto')).isoformat(timespec='seconds')
    report=dict(checked=now,source='OpenStreetMap contributors, ODbL',attribution='https://www.openstreetmap.org/copyright',candidates=[],status='unavailable')
    try:
        url=ENDPOINT+'?'+parse.urlencode({'data':QUERY})
        with client.open(request.Request(url,headers={'User-Agent':ua}),timeout=23) as res:
            raw=res.read(786433)
        if len(raw)>786432:raise ValueError('response exceeds size limit')
        payload=json.loads(raw)
        if payload.get('remark') or not isinstance(payload.get('elements'),list):raise ValueError('incomplete Overpass response')
        report['candidates']=shortlist(payload,sources)
        report['status']='ok'
    except (OSError,ValueError,TypeError,KeyError) as error:
        print('::warning:: employer candidate source unavailable:',type(error).__name__)
    (p/'candidates.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print('Employer candidates:',report['status'],len(report['candidates']))
if __name__=='__main__':run()
