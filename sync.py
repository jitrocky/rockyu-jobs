import datetime as dt, hashlib, html, json, re, sys, tempfile, zipfile, urllib.request
from pathlib import Path

from html.parser import HTMLParser
now=lambda:dt.datetime.now(dt.timezone.utc)
class Extract(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts=[]
    def handle_data(self,d): self.parts.append(d)
    def handle_endtag(self,t):
        if t in ('li','p','div','h3'): self.parts.append('\n')
def clean(s):return ' '.join(html.unescape(str(s)).split())
def norm(s):return clean(s).casefold()
def jobs(rows):
    seen=set()
    for j in rows:
        url=j['url']
        if not re.fullmatch(r'https://jobicy.com/jobs/[\w-]+/?',url):continue
        title,company=map(clean,(j['jobTitle'],j['companyName']))
        geo=clean(j['jobGeo'])
        if not title or not company or not re.search(r'\bCanada\b',geo,re.I):continue
        pub=dt.datetime.fromisoformat(j['pubDate'])
        end=dt.datetime.fromisoformat(j['expiryDate']) if j.get('expiryDate') else pub+dt.timedelta(days=7)
        if end<=now() or pub>now()+dt.timedelta(minutes=5):continue
        keys={('id',str(j['id'])),('url',url.rstrip('/')),('job',norm(company),norm(title),tuple(j.get('jobTypeSlugs') or []))}
        if seen&keys:continue
        seen.update(keys)
        parser=Extract()
        parser.feed(j.get('jobDescription') or '')
        lines=[clean(x) for x in ''.join(parser.parts).splitlines() if len(clean(x))>=45]
        line=next((x for x in lines if re.search(r"^(?:you will|you.ll|develop |design |manage |build |lead |support |work |create |as (?:a|the) |in this role|responsible for|we.re looking|we are seeking)",x,re.I)),clean(j.get('jobExcerpt','')))
        line=re.split(r'(?<=[.!?])\s+',line)[0]
        if len(line)>310:line=line[:310].rsplit(' ',1)[0]+'…'
        yield dict(title=title,company=company,url=url,geo=geo,pub=pub.isoformat(),end=end.isoformat(),excerpt=line,kind=', '.join(j.get('jobType') or []))
def run():
    local=len(sys.argv)>1
    raw=Path(sys.argv[1]).read_bytes() if local else urllib.request.urlopen(urllib.request.Request('https://jobicy.com/api/jobs?geo=canada&count=50',headers={'User-Agent':'RockYu-Jobs/2.0 (+https://jobs.rockyu.ca)'}),timeout=60).read()
    feed=json.loads(raw)
    rows=list(jobs(feed['jobs']))
    if not rows and feed.get('jobCount')!=0:raise ValueError('Feed validation failed')
    if local:
        import ctranslate2 as ct,sentencepiece as sp
        tmp=tempfile.TemporaryDirectory()
        archive=Path(sys.argv[2])
        if hashlib.sha256(archive.read_bytes()).hexdigest()!='433e7c4f034d87fbe2353161e05f18646d7999452f801a4e1f0378522b9850ab':raise ValueError('Model hash mismatch')
        zipfile.ZipFile(archive).extractall(tmp.name)
        root=Path(tmp.name)/'translate-en_zh-1_9'
        model=ct.Translator(str(root/'model'),compute_type='int8',intra_threads=2)
        tok=sp.SentencePieceProcessor(model_file=str(root/'sentencepiece.model'))
        def translate(texts):
            output=model.translate_batch([tok.encode(x,out_type=str) for x in texts],beam_size=3,max_batch_size=12,max_decoding_length=160)
            return [tok.decode(o.hypotheses[0]).replace('▁',' ').strip() for o in output]
    else:
        from transformers import MarianMTModel, MarianTokenizer
        import torch
        torch.set_num_threads(2)
        repo='Helsinki-NLP/opus-mt-en-zh'
        revision='408d9bc410a388e1d9aef112a2daba955b945255'
        tok=MarianTokenizer.from_pretrained(repo,revision=revision)
        model=MarianMTModel.from_pretrained(repo,revision=revision).eval()
        @torch.inference_mode()
        def translate(texts):
            out=[]
            for i in range(0,len(texts),8):
                batch=tok(texts[i:i+8],return_tensors='pt',padding=True,truncation=True,max_length=256)
                seq=model.generate(**batch,num_beams=2,max_new_tokens=150)
                out.extend(tok.batch_decode(seq,skip_special_tokens=True))
            return out
    for src,dest in [('title','zh'),('excerpt','summary')]:
        sub=[x for x in rows if x[src]]
        for item,value in zip(sub,translate([x[src] for x in sub]),strict=True):
            item[dest]=value
    glossary=json.loads(Path('titles.json').read_text())
    for x in rows:
        x['zh']=glossary.get(x['title'],x['zh'])
        x['local']=bool(re.search(r'\b(montr[eé]al|qu[eé]bec|QC)\b',x['title']+' '+x['geo'],re.I))
    data={'updated':now().isoformat(),'sourceTime':feed.get('lastUpdate'),'jobs':rows}
    Path('feed.json').write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
    print(len(rows),'jobs')
if __name__=='__main__':run()
