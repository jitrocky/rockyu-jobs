const fs=require('node:fs');
const {test}=require('node:test');
test('本地岗位优先、分类与搜索、职位卡和原岗链接',async()=>{ await (
async (html,js)=>{
const assert=(v,n)=>{if(!v)throw Error(n)}
const section=html.slice(html.indexOf('<section id="local"'),html.indexOf('<section id="community"'))
assert(html.indexOf('<section id="local"')<html.indexOf('<form id="search"'),'本地岗位应排在跨平台搜索前')
const buttons=[...section.matchAll(/<button[^>]*data-local-cat="([^"]+)"/g)].map(m=>m[1])
assert(buttons.slice(0,5).join(',')==='全部,仓库,餐饮,零售,行政','首屏分类必须按顺序出现在 HTML')
assert(html.includes('href="/employers"'),'保留商家投稿')
class El {constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent='';this.value=''}append(...children){this.children.push(...children)}replaceChildren(...children){this.children=children}setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]}}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new El('div'));return els.get(id)}
const controls=buttons.map(cat=>{const el=new El('button');el.setAttribute('data-local-cat',cat);return el})
const now=new Date(Date.now()-86400000).toISOString().slice(0,10)
const row=(category,id,title,city)=>({category,id,title,city,company:'雇主 '+id,url:'https://careers.accor.com/job/'+id,checked:now,auto:true})
const rows=[row('仓库','1','仓库工','Brossard'),row('餐饮','2','厨师','Montréal'),row('行政','3','办公室助理','Laval')]
const document={getElementById:get,createElement:tag=>new El(tag),querySelectorAll:()=>controls};
const fakeFetch=async url=>({ok:true,json:async()=>({jobs:url.endsWith('discovered.json')?rows:[]})})
new Function('document','fetch','setInterval','URL','AbortSignal',js)(document,fakeFetch,()=>{},URL,{timeout:()=>null})
for(let i=0;i<30;i++)await Promise.resolve();
const titles=()=>get('localList').children.flatMap(c=>c.children.filter(n=>n.tag==='h3').map(n=>n.textContent))
assert(titles().length===3,'打开页面显示三条岗位')
controls[1].onclick()
assert(titles().join(',')==='仓库工','点仓库只显示仓库岗位')
assert(controls[1].attrs['aria-pressed']==='true','当前分类可辨认')
const card=get('localList').children[0]
assert(card.children[0].tag==='h3'&&card.children[1].textContent.includes('Brossard')&&card.children[1].textContent.includes('雇主 1'),'职位标题和地点、雇主优先')
assert(card.href===rows[0].url,'链接直达原岗位')
get('localTerm').value='Laval';get('localTerm').oninput();
assert(titles().length===0,'城市搜索和分类叠加')
controls[0].onclick()
assert(titles().join(',')==='办公室助理','返回全部时保留搜索')
return '首页顺序、分类、搜索、职位卡片、原站链接通过'
})(fs.readFileSync('dist/index.html','utf8'),fs.readFileSync('dist/local.js','utf8')); });

const assertPosting=require('node:assert/strict')
const filePosting=require('node:fs')
const {test:postingTest}=require('node:test')
postingTest('homepage features only an active direct delivery vacancy',async()=>{
 const html=filePosting.readFileSync('dist/index.html','utf8')
 assertPosting.match(html,/<a[^>]+id="featuredLocalPosting"[^>]+href="\/employer-jobs\?job=laogao-delivery"[^>]+hidden/)
 assertPosting.ok(html.indexOf('id="featuredLocalPosting"')<html.indexOf('id="local"'))
 assertPosting.doesNotMatch(html,/CACN2025/)
 const feature=html.match(/<script id="featuredLocalPostingScript">([\s\S]*?)<\/script>/)[1]
 const {makeApp}=await import('./submission-app.mjs')
 for(const [timestamp,shown] of [['2026-12-20T10:10:00Z',true],['2027-01-20T00:00:00Z',false]]){
   const app=makeApp(undefined,()=>Date.parse(timestamp))
   const card={hidden:true,getAttribute:()=>'/employer-jobs?job=laogao-delivery'}
   const request=(path,options)=>app.request('https://jobs.rockyu.ca'+path,options,{})
   await new Function('document','fetch',feature.replace('returnFeatured();','return returnFeatured();'))({getElementById:()=>card},request)
   assertPosting.equal(card.hidden,!shown)
 }
})
