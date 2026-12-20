"""Check public links only. Never fetch job text or follow redirects."""
import json,time,datetime as dt
from pathlib import Path
from urllib import request,error,parse,robotparser
from zoneinfo import ZoneInfo
allowed={'careers.walmart.ca','jobs.scotiabank.com','careers.compass-canada.com'}
ua='RockYuLinkCheck/1.0 (+https://jobs.rockyu.ca/)'
class Direct(request.HTTPRedirectHandler):
    def redirect_request(self,*args):return None
client=request.build_opener(Direct)
def check(data):
    today=dt.datetime.now(ZoneInfo('America/Toronto')).date()
    rules={};result=[];seen=set()
    for item in data['jobs']:
        u=parse.urlsplit(item['url'])
        if u.scheme!='https' or u.netloc not in allowed|{'careers.fedex.com'} or u.query or u.fragment:raise ValueError('Unexpected link')
        key=(u.netloc,item['id'])
        if key in seen or item['url'] in seen:continue
        seen.update((key,item['url']))
        if u.netloc in allowed:
            try:
                if u.netloc not in rules:
                    rules[u.netloc]=None
                    with client.open(request.Request('https://'+u.netloc+'/robots.txt',headers={'User-Agent':ua}),timeout=12) as f:
                        raw=f.read(150000).decode('utf8')
                    if 'user-agent:' not in raw.lower():raise ValueError('robots')
                    robots=robotparser.RobotFileParser()
                    robots.parse(raw.splitlines())
                    rules[u.netloc]=robots
                policy=rules[u.netloc]
                if policy and policy.can_fetch(ua,item['url']):
                    time.sleep(max(2,policy.crawl_delay(ua) or 0))
                    req=request.Request(item['url'],method='HEAD',headers={'User-Agent':ua})
                    with client.open(req,timeout=15) as r:
                        if r.status==200 and 'text/html' in r.headers.get('Content-Type',''):
                            item['reachable']=str(today)
            except error.HTTPError as e:
                print(item['id'],e.code)
                if e.code in (404,410) and e.url==item['url']:continue
                if e.code in (403,429):rules[u.netloc]=None
            except (OSError,ValueError) as e:print(item['id'],type(e).__name__)
        if (today-dt.date.fromisoformat(item['checked'])).days<14:result.append(item)
    return {'jobs':result}
if __name__=='__main__':
    p=Path('local.json')
    data=check(json.loads(p.read_text()))
    print('Links retained:',len(data['jobs']))
    p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
