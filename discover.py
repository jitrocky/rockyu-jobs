"""Daily index of links only. No application pages, user data or job descriptions stored."""
import datetime as dt, json, re, html, unicodedata, sys
from pathlib import Path
from urllib import request,parse,robotparser
from xml.etree import ElementTree as ET
from zoneinfo import ZoneInfo
from employers import FIRMS, RSS, MAP, extract
from concurrent.futures import ThreadPoolExecutor
from check_links import client,ua
W='careers.walmart.ca'
A='careers.accor.com'
S='jobs.scotiabank.com'
sources={W:'/sitemap.xml',A:'/vacanciessitemap.xml',S:'/sitemap.xml'}
sources.update({h:'/sitemap.xml' for h in FIRMS})
today=dt.datetime.now(ZoneInfo('America/Toronto')).date()
cities='Montréal|Montréal-Est|Laval|Longueuil|Brossard|Dorval|Saint-Laurent|Pointe-Claire|Westmount|Candiac|Boucherville|Terrebonne|Saint-Constant|Saint-Bruno-de-Montarville|La Prairie|Saint-Lambert|Repentigny|Saint-Léonard|Anjou|Kirkland|Châteauguay|Saint-Eustache|Saint-Hubert|Verdun|LaSalle|Boisbriand|Blainville|Mirabel|Lachine|Saint-Bruno|Rosemère|Vaudreuil-Dorion|Baie-d’Urfé|Mont-Royal|Beaconsfield|Kahnawake|Chambly|Saint-Basile-le-Grand|Mercier|Sainte-Julie|Sainte-Thérèse|Delson|Beloeil|Varennes|Senneville|Pincourt|Outremont|Pointe-aux-Trembles|Montréal-Nord|Dollard-des-Ormeaux|Saint-Lazare|Mascouche|Côte-Saint-Luc|Montréal-Ouest|Sainte-Anne-de-Bellevue|Sainte-Catherine|Sainte-Anne-des-Plaines'
def key(s):
    return re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode()).strip('-')
places={key(c):c for c in cities.split('|')}
places['st-laurent']='Saint-Laurent'
# Own short Chinese labels for selected occupations. Skip unknown role types.
rules={
 W:[
 ('leader.*stockage|stocking-team-lead','仓库','库存组长'),
 ('dechargement|unloader','仓库','卸货员'),
 ('manutentionnaire|material-handler','仓库','物料搬运员'),
 ('warehouse|entrepot|order-filler','仓库','仓储与订单配货'),
 ('leader.*alimentation|food.*team-lead','零售','食品区组长'),
 ('front-end-team-lead|leader.*caisses','零售','收银区组长'),
 ('caissier|cashier|aire-des-caisses','零售','收银区店员'),
 ('boulangerie|bakery','零售','烘焙与熟食区店员'),
 ('stocking|stockage','零售','补货岗位'),
 ('marchandise-generale|general-merchandise','零售','日用百货店员'),
 ('mode|fashion','零售','服饰区店员'),
 ('service-a-la-clientele|customer-service','零售','顾客服务岗位'),
 ('fruits-et-legumes|produce-associate','零售','果蔬区店员'),
 ('traitement-des-commandes|omni-customer','零售','网购订单处理员'),
 ('epicerie|grocery','零售','食品杂货区店员')],
 A:[
 ('adjoint.*reception','行政','前台副经理'),
 ('superviseur.*reception|front-office-supervisor','行政','酒店前台主管'),
 ('receptionniste|front-desk-agent','行政','酒店前台接待'),
 ('debarrasseur|suiteur|busser','餐饮','餐厅收台与传菜'),
 ('directeur.*restauration|director-of-food','餐饮','餐饮总监'),
 ('chef.*patissier|pastry-chef','餐饮','西点主厨'),
 ('commis-patissier','餐饮','西点助理'),
 ('chef.*de-partie','餐饮','厨房分区主厨'),
 ('capitaine-service-aux-chambres','餐饮','客房送餐领班'),
 ('cuisinier|commis-de-cuisine|cook','餐饮','厨房烹饪岗位'),
 ('plongeur|dishwasher','餐饮','洗碗员'),
 ('serveur|serveuse|server','餐饮','餐饮服务员'),
 ('bartender|barman','餐饮','调酒师'),
 ('administrative-assistant|adjoint.*administrati','行政','行政助理')],
 S:[
 ('administrative-support-assistant|administrative-associate|administrative-assistant|associe.*a-l-administration|adjoint.*administrati','行政','行政助理'),
 ('portfolio-administrator|administrateur.*portefeuille','行政','投资组合行政专员'),
 ('regional-administrative-specialist|specialiste-de-l-administration-regionale','行政','区域行政专员'),
 ('credit-documentation|documentation-de-credit','行政','信贷文件专员'),
 ('executive-assistant|adjoint.*direction','行政','主管行政助理'),
 ('office-administrator|administrateur-de-bureau','行政','办公室行政专员')]
}
def classify(host,slug):
    for pat,cat,title in rules[host]:
        if re.search(r'(?:^|-)(?:'+pat+r')(?:-|$)',slug):return cat,title
def candidate(host,item):
    url=(item.findtext('link' if host==S else '{*}loc') or '').strip()
    u=parse.urlsplit(url)
    if u.scheme!='https' or u.netloc!=host or u.query or u.fragment or len(url)>500:return
    path=parse.unquote(u.path)
    until=None
    if host==W:
        m=re.fullmatch('/job/([a-z-]+)/([a-z0-9-]+)/4853/([0-9]+)/?',path)
        if not m:return
        city,slug,code=m.groups()
        firm='Walmart'
    elif host==A:
        m=re.fullmatch('/global/en/job/([a-z0-9-]+?)-in-([a-z0-9-]+)-canada-jid-([0-9]+)/?',path)
        if not m:return
        slug,hotel,code=m.groups()
        city=next((p for p in places if hotel.endswith('-'+p) or hotel==p),None)
        firm='Accor'+(' · Sofitel' if 'sofitel' in hotel else ' · Fairmont' if 'fairmont' in hotel else '')
    else:
        if not re.fullmatch(r'/(?:[A-Za-z0-9_-]+/)?job/[^/]+/\d+/?',path):return
        location=[key(x) for x in (item.findtext('{*}location') or '').split(',')]
        if location[1:3]!=['qc','ca']:return
        city=location[0]
        slug=key((item.findtext('title') or '').split(' (Montreal,')[0])
        if not classify(host,slug):return
        raw=' '.join(re.sub('<[^>]+>',' ',html.unescape((item.findtext('description') or ''))).split())
        match=re.search(r'(?:Requisition ID|Numéro de la demande)\s*:\s*(\d{5,9})\b',raw,re.I)
        if not match:return
        code=match[1]
        firm='Scotiabank'
        until=item.findtext('{*}expiration_date')
        if until and dt.date.fromisoformat(until[:10])<today:return
    role=classify(host,slug)
    if city not in places or not role:return
    cat,label=role
    return dict(category=cat,company=firm,title=label,city=places[city],id=code,url=url,checked=str(today),auto=True,**({'until':until[:10]} if until else {}))
def read(host,path,limit):
    req=request.Request('https://'+host+path,headers={'User-Agent':ua})
    with client.open(req,timeout=75) as f:
        data=f.read(limit+1)
    if len(data)>limit:raise ValueError('Feed too large')
    return data
def collect(host,fixture=None):
    policy=None
    if fixture:raw=Path(fixture).read_bytes()
    else:
        txt=read(host,'/robots.txt',300000).decode('utf-8-sig')
        if 'user-agent:' not in txt.lower():raise ValueError('Invalid robots')
        policy=robotparser.RobotFileParser()
        policy.parse(txt.splitlines())
        if not policy.can_fetch(ua,'https://'+host+sources[host]):raise ValueError('Disallowed')
        raw=read(host,sources[host],60000000)
    if b'<!DOCTYPE' in raw or b'<!ENTITY' in raw:raise ValueError('Invalid XML')
    root=ET.fromstring(raw)
    entries=root.findall('./channel/item' if host==S or host in RSS else '{*}url')
    if not entries:raise ValueError('Unknown format')
    out={}
    for item in entries:
        job=extract(host,item,places,today) if host in FIRMS else candidate(host,item)
        if job and (not policy or policy.can_fetch(ua,job['url'])):out.setdefault((job['title'],job['city'],job.get('area','')) if host=='aramarkcareers.com' else job['id'],job)
    return list(out.values())
def run():
    dest=Path('discovered.json')
    previous=json.loads(dest.read_text())['jobs'] if dest.exists() else []
    result=[];status={}
    def task(host):
        return collect(host)
    with ThreadPoolExecutor(max_workers=3) as pool:
        futures={h:pool.submit(task,h) for h in sources}
    for host in sources:
        try:
            batch=futures[host].result()
            result.extend(batch)
            status[host]=len(batch)
        except Exception as e:
            print('::warning::',host,type(e).__name__,str(e)[:100])
            status[host]=None
            result.extend(j for j in previous if parse.urlsplit(j['url']).hostname==host and 0<=(today-dt.date.fromisoformat(j['checked'])).days<3)
    print(status)
    if all(v is None for v in status.values()):raise RuntimeError('All sources failed')
    dest.write_text(json.dumps(dict(synced=str(today),sources=status,jobs=result),ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':run()
