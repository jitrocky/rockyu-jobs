(()=>{
const get=id=>document.getElementById(id), cats=['仓库','餐饮','零售','行政']
const root='https://raw.githubusercontent.com/jitrocky/rockyu-jobs/main/'
const allowed=['careers.fedex.com','careers.walmart.ca','careers.compass-canada.com','jobs.scotiabank.com']
const node=(tag,text,cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n}
let rows=[],chosen='全部',limit=6,backup=false
function valid(j){
 try{
  const u=new URL(j.url)
  const age=Date.now()-Date.parse(j.checked+'T00:00:00-05:00')
  return cats.includes(j.category)&&allowed.includes(u.hostname)&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.pathname.includes('/')&&j.title&&j.city&&j.company&&j.id&&age>=-3600000&&age<14*86400000&&(!j.until||Date.now()<Date.parse(j.until+'T23:59:59-04:00'))
 }catch{return false}
}
function drawLocal(){
 const list=get('localList'), term=get('localTerm').value.trim().toLowerCase()
 const ids=new Set()
 const active=rows.filter(j=>{
  if(!valid(j))return false
  const key=new URL(j.url).hostname+':'+j.id
  if(ids.has(key)||ids.has(j.url))return false
  ids.add(key);ids.add(j.url);return true
 })
 const hits=active.filter(j=>(chosen==='全部'||chosen===j.category)&&[j.title,j.company,j.city,j.id,j.category].join(' ').toLowerCase().includes(term))
 get('localInfo').textContent=(backup?'备用清单 · ':'')+hits.length+' 条雇主直达链接'
 list.replaceChildren()
 get('localTabs').replaceChildren()
 for(const cat of ['全部',...cats]){
  const tab=node('button',cat+' '+active.filter(j=>cat==='全部'||j.category===cat).length)
  tab.setAttribute('aria-pressed',String(chosen===cat))
  tab.onclick=()=>{chosen=cat;limit=6;drawLocal()}
  get('localTabs').append(tab)
 }
 for(const j of hits.slice(0,limit)){
  const a=node('a','','localCard')
  a.href=j.url;a.target='_blank';a.rel='noopener noreferrer'
  const head=node('div','','localHead')
  head.append(node('b',j.category),node('span',j.city))
  a.append(head,node('h3',j.title),node('div',j.company,'firm'),node('div','编号 '+j.id,'ref'))
  const foot=node('div','','localHead')
  foot.append(node('span',j.checked.slice(5)+' 核对'+(j.reachable?' · '+j.reachable.slice(5)+' 链接可达':'')),node('strong','查看原岗 ↗'))
  a.append(foot);list.append(a)
 }
 get('moreLocal').hidden=hits.length<=limit
 if(!hits.length)list.append(node('p','暂无符合条件的近期链接，可以清空关键词，或用上方跨平台搜索。'))
}
get('moreLocal').onclick=()=>{limit+=6;drawLocal()}
get('localTerm').oninput=()=>{limit=6;drawLocal()}
async function read(path,remote){
 const r=await fetch((remote?root:'/')+path,{signal:AbortSignal.timeout(8500),referrerPolicy:'no-referrer'})
 if(!r.ok)throw Error('unavailable')
 return r.json()
}
async function refresh(){
 const load=async remote=>{
  const data=await read('local.json',remote)
  if(!Array.isArray(data.jobs))throw Error('invalid')
  rows=data.jobs;backup=!remote;drawLocal()
 }
 if(!rows.length)await load(false).catch(()=>{})
 await load(true).catch(()=>{backup=true;drawLocal()})
 const market=await read('market.json',true).catch(()=>read('market.json',false)).catch(()=>null)
 if(market?.month&&market.counts){
  get('month').textContent=market.month+' · 蒙特利尔市历史招聘'
  get('figures').replaceChildren(...cats.map(c=>{
   const item=node('div',c);item.append(node('b',market.counts[c]));return item
  }))
  get('market').hidden=false
 }
}
refresh();setInterval(refresh,3600000)
})()
