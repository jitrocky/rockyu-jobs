const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
class Element{
 constructor(){this.attrs={};this.children=[];this.hidden=false;this.textContent=''}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(key,value){this.attrs[key]=value}
}
const catalog=JSON.parse(fs.readFileSync('dist/job-places.json','utf8'))
const jobs=Object.keys(catalog).map(url=>({url,id:url.split('/').pop(),company:'Walmart',title:'fixture'}))
test('only checked addresses appear on the map and category results are respected',async()=>{
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id)}
 const container=get('localMapPanel');container.hidden=true
 const bases=[]
 const map={on(){return this},fitBounds(){return this},setView(){return this},invalidateSize(){return this}}
 const group={addTo(){return this},clearLayers(){bases.length=0}}
 const L={map:()=>map,layerGroup:()=>group,tileLayer:()=>({on(){return this},addTo(){return this}}),marker:(pos,options)=>({bindPopup(){return this},addTo(){bases.push({pos,options});return this}}),divIcon:x=>x}
 let reads=0
 const context=vm.createContext({L,AbortSignal,document:{getElementById:get,createElement:()=>new Element()},fetch:async()=>{reads++;return{ok:true,json:async()=>catalog}},setTimeout,clearTimeout})
 vm.runInContext(fs.readFileSync('dist/jobs-map.js','utf8'),context)
 const known=jobs.filter(j=>['104786998912','104763468832','104699014624'].includes(j.id))
 const unknown={...known[0],url:'https://careers.walmart.ca/job/unknown/4853/000'}
 await context.jobsGeo.update([...known,unknown])
 assert.equal(reads,0,'no map requests in list view')
 await get('showJobMap').onclick()
 assert.match(get('jobMapStatus').textContent,/3 个岗位/)
 assert.equal(bases.length,2,'same work address yields just one pin')
 assert.equal(get('jobMapCards').children.length,2)
 await context.jobsGeo.update([known.find(j=>j.id==='104786998912')])
 assert.equal(bases.length,1)
 assert.match(get('jobMapStatus').textContent,/1 个岗位/)
 await context.jobsGeo.update([unknown])
 assert.equal(bases.length,0)
 assert.equal(get('jobMapCanvas').hidden,true)
 assert.match(get('jobMapStatus').textContent,/暂无/)
 await get('showJobList').onclick()
 assert.equal(get('localList').hidden,false)
 assert.equal(container.hidden,true)
 assert.equal(reads,1)
})
test('initial coverage retains at least five verified addresses and valid coordinates',()=>{
 assert.ok(Object.keys(catalog).length>=6)
 assert.ok(new Set(Object.values(catalog).map(x=>x.source)).size>=5)
 for(const [url,p] of Object.entries(catalog)){
  assert.match(url,/^https:\/\//)
  assert.ok(p.latitude>45&&p.latitude<46&&p.longitude>-74&&p.longitude<-73)
  assert.match(p.address,/^\d+/)
  assert.match(p.source,/^https:\/\//)
 }
})
