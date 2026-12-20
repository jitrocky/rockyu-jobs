(async function(){
const by=id=>document.getElementById(id)
const area=by('feed'), info=by('sync'), filter=by('keyword'), more=by('more'), region=by('region')
const date=(s,opts={})=>new Date(s).toLocaleString('zh-CN',{timeZone:'America/Toronto',month:'numeric',day:'numeric',...opts})
const el=(tag,text,cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e}
let items=[],limit=6
function render(){
  const now=Date.now(),term=filter.value.trim().toLowerCase()
  const matches=items.filter(j=>Date.parse(j.end)>now&&(!region.checked||j.local)&&[j.zh,j.title,j.company,j.geo,j.kind,j.excerpt,j.summary].join(' ').toLowerCase().includes(term))
  area.replaceChildren()
  by('count').textContent=matches.length+' 个职位'
  for(const j of matches.slice(0,limit)){
    const card=el('article','','posting'),top=el('div','','meta')
    top.append(el('b',j.company),el('span',date(j.pub)+' 发布'))
    const details=el('details',''),link=el('a','去 Jobicy 查看并申请 ↗')
    details.append(el('summary','中文摘译与原文'),el('p',j.summary||'暂无摘译'),el('p',j.excerpt))
    link.href=j.url;link.target='_blank';link.rel='noopener noreferrer'
    card.append(top,el('h3',j.zh||j.title),el('div',j.title,'en'),el('div',(j.local?'提及魁省或蒙特利尔 · ':'')+j.geo+' · '+({'Full-Time':'全职','Part-Time':'兼职','Contract':'合同制'}[j.kind]||j.kind||'工时未注明'),'geo'),details,link)
    area.append(card)
  }
  if(!matches.length)area.append(el('p',items.length?'没有匹配的岗位。可以清空关键词或取消地区筛选。':'暂时没有可展示的职位，请使用本地搜索。'))
  more.hidden=matches.length<=limit
  more.textContent='再看 '+Math.min(6,Math.max(0,matches.length-limit))+' 个职位 ↓'
}
function reset(){limit=6;render()}
filter.oninput=region.onchange=reset
more.onclick=()=>{limit+=6;render()}
let latest=0
async function update(url){
 try{
   const res=await fetch(url,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)})
   if(!res.ok)return
   const data=await res.json(), stamp=Date.parse(data.updated)
   if(!Array.isArray(data.jobs)||!(stamp>latest)||stamp>Date.now()+300000)return
   const safe=data.jobs.filter(j=>/^https:\/\/jobicy\.com\/jobs\/[\w-]+\/?$/.test(j.url)&&Date.parse(j.end)>Date.now())
   const age=(Date.now()-stamp)/3600000
   latest=stamp
   items=age>72?[]:safe.sort((a,b)=>Number(b.local)-Number(a.local)||Date.parse(b.pub)-Date.parse(a.pub))
   info.textContent='同步于 '+date(data.updated,{hour:'2-digit',minute:'2-digit',hour12:false})+'（蒙特利尔）'+(age>72?' · 数据过旧，已暂停展示':age>30?' · 更新延迟':'')
   render()
 }catch{}
}
async function refresh(){
 await Promise.all([update('/feed.json'),update('https://raw.githubusercontent.com/jitrocky/rockyu-jobs/main/feed.json')])
 if(latest&&Date.now()-latest>72*3600000){items=[];info.textContent="同步已延迟超过 72 小时，已暂停展示";render()}else if(latest){render()}else{info.textContent='职位暂时加载失败，请稍后刷新';render()}
}
await refresh()
setInterval(refresh,3600000)
})()
