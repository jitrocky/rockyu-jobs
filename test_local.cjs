const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const vm=require('node:vm')
const source=readFileSync('dist/local.js','utf8')
const data=JSON.parse(readFileSync('dist/discovered.json','utf8'))
class Element {
 constructor(){this.children=[];this.value='';this.attrs={}}
 append(...items){this.children.push(...items)}
 replaceChildren(...items){this.children=items}
 setAttribute(key,value){this.attrs[key]=value}
 getAttribute(key){return this.attrs[key]}
}
async function render(){
 const elements=new Map()
 const get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id)}
 const html=readFileSync('dist/index.html','utf8')
 get('localTabs').append(...[...html.matchAll(/<button[^>]*data-local-cat="([^"]+)"/g)].map(([,cat])=>{
  const button=new Element();button.setAttribute('data-local-cat',cat);return button
 }))
 const stamp=Date.parse(data.synced+'T12:00:00-05:00')
 class FixedDate extends Date { static now(){return stamp} }
 const stale='2000-01-01'
 const jobs=[...data.jobs,{...data.jobs[0],id:'bad1',url:'https://example.com/job/not-a-source/1'},{...data.jobs[0],id:'bad2',checked:stale}]
 await vm.runInNewContext(source.replace('refresh();setInterval(refresh,3600000)','return refresh()'),{
  document:{getElementById:get,createElement:()=>new Element(),querySelectorAll:()=>get('localTabs').children},Date:FixedDate,URL,AbortSignal,
  fetch:async url=>({ok:true,json:async()=>url.endsWith('/discovered.json')?{...data,jobs}:{jobs:[]}})
 })
 return get
}
test('current data renders all authorized sources and all eight occupation filters',async()=>{
 const get=await render()
 assert.equal(get('localInfo').textContent, data.jobs.length+' 个职位')
 assert.equal(get('autoInfo').textContent, undefined)
 const tabs=get('localTabs').children
 for(const category of ['仓库','餐饮','零售','行政','配送','物流','生产维修','安保']){
   const tab=tabs.find(t=>t.getAttribute('data-local-cat')===category)
   assert.ok(tab,category)
   tab.onclick()
   assert.match(get('localInfo').textContent,/^[1-9]/)
   assert.ok(get('localList').children.every(row=>row.children.at(-1).children[0].textContent===category))
 }
})
