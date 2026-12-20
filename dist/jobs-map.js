(()=>{
 const get=id=>document.getElementById(id)
 const list=get('localList'), more=get('moreLocal'), panel=get('localMapPanel'), canvas=get('jobMapCanvas')
 const status=get('jobMapStatus'), cards=get('jobMapCards'), warning=get('jobMapWarning')
 const listButton=get('showJobList'), mapButton=get('showJobMap')
 const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
 let jobs=[],catalog,loadingMap,map,layer,epoch=0,open=false,hideMore=true
 function loadPlaces(){
  catalog??=fetch('/job-places.json',{signal:AbortSignal.timeout(7500)}).then(r=>{
   if(!r.ok)throw Error();return r.json()
  }).catch(e=>{catalog=undefined;throw e})
  return catalog
 }
 function asset(tag,url,integrity){
  return new Promise((resolve,reject)=>{
   const n=document.createElement(tag),timer=setTimeout(()=>{n.remove();reject(Error())},7000)
   const finish=(done)=>{clearTimeout(timer);done()}
   n.crossOrigin='anonymous';n.integrity=integrity
   if(tag==='script')n.src=url;else{n.rel='stylesheet';n.href=url}
   n.onload=()=>finish(resolve);n.onerror=()=>finish(reject)
   document.head.append(n)
  })
 }
 async function leaflet(){
  if(globalThis.L)return globalThis.L
  const root='https://unpkg.com/leaflet@1.9.4/dist/'
  loadingMap??=Promise.all([
   asset('link',root+'leaflet.css','sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='),
   asset('script',root+'leaflet.js','sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=')
  ]).catch(e=>{loadingMap=undefined;throw e})
  await loadingMap;return globalThis.L
 }
 function placeCard(group,popup=false){
  const card=el('article','');card.className='map-place'
  card.append(el('h3',group.place.address))
  for(const j of group.jobs){
   const a=el('a',j.title+' · '+j.company+' ↗')
   a.href=j.url;a.target='_blank';a.rel='noopener noreferrer';card.append(a)
  }
  if(!popup){
   const p=group.place,a=el('a','在 OpenStreetMap 查看此地点 ↗')
   a.href='https://www.openstreetmap.org/?mlat='+p.latitude+'&mlon='+p.longitude+'#map=17/'+p.latitude+'/'+p.longitude
   a.target='_blank';a.rel='noopener noreferrer';card.append(a)
  }
  return card
 }
 async function render(){
  const seq=++epoch
  if(!open)return
  status.textContent='正在查找已核实的工作地点…'
  warning.hidden=true
  cards.replaceChildren()
  layer?.clearLayers()
  let places
  try{places=await loadPlaces()}catch{if(seq===epoch)status.textContent='地点暂时无法加载，请切回列表。';return}
  if(seq!==epoch)return
  const groups=new Map();let count=0
  for(const j of jobs){
   if(!Object.hasOwn(places,j.url))continue
   const p=places[j.url]
   if(typeof p.address!=='string'||!Number.isFinite(p.latitude)||!Number.isFinite(p.longitude)||p.latitude<45||p.latitude>46||p.longitude<-74||p.longitude>-73)continue
   const key=p.latitude+':'+p.longitude
   if(!groups.has(key))groups.set(key,{place:p,jobs:[]})
   groups.get(key).jobs.push(j);count++
  }
  canvas.hidden=count===0
  if(!count){status.textContent='当前筛选暂无已核实地址的岗位。切回列表可看全部结果。';return}
  status.textContent=count+' 个岗位 · '+groups.size+' 个地点'+(jobs.length>count?' · 其余 '+(jobs.length-count)+' 个在列表中':'')
  cards.replaceChildren(...[...groups.values()].map(group=>placeCard(group)))
  try{
   const L=await leaflet();if(seq!==epoch)return
   if(!map){
    map=L.map(canvas,{scrollWheelZoom:false,zoomControl:true})
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
     maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).on('tileerror',()=>{warning.hidden=false;warning.textContent='地图底图加载失败，仍可查看下方地址。'}).on('tileload',()=>{warning.hidden=true}).addTo(map)
    layer=L.layerGroup().addTo(map)
   }
   const bounds=[]
   for(const group of groups.values()){
    const loc=[group.place.latitude,group.place.longitude];bounds.push(loc)
    L.marker(loc,{title:group.place.address,alt:group.place.address,icon:L.divIcon({className:'job-map-pin',html:String(group.jobs.length),iconSize:[28,28]})}).bindPopup(placeCard(group,true)).addTo(layer)
   }
   map.invalidateSize({pan:false})
   if(bounds.length===1)map.setView(bounds[0],14)
   else map.fitBounds(bounds,{padding:[24,24],maxZoom:14})
  }catch{if(seq===epoch){canvas.hidden=true;warning.hidden=false;warning.textContent='地图暂时打不开，可查看下方地址和原岗位。'}}
 }
 function select(next){
  if(open===next)return
  if(next)hideMore=more.hidden
  open=next
  listButton.setAttribute('aria-pressed',String(!open));mapButton.setAttribute('aria-pressed',String(open))
  list.hidden=open;panel.hidden=!open;more.hidden=open||hideMore
  return render()
 }
 listButton.onclick=()=>select(false);mapButton.onclick=()=>select(true)
 get('jobMapToggle').hidden=false
 globalThis.jobsGeo={update(rows){jobs=rows;hideMore=more.hidden;if(open)more.hidden=true;return render()}}
})()
