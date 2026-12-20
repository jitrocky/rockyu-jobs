const {test}=require('node:test')
const assert=require('node:assert/strict')
const fields={company:'Example Café',title:'后厨帮工',city:'Brossard',kind:'兼职',pay:'$20/h',email:'hr@example.org',apply:'https://example.org/careers/1',description:'长期兼职，提供培训。',consent:'yes',website:''}
test('only valid local, consenting forms can enter moderation; links must be HTTPS',async()=>{
 const {validate,publicJob}=await import('./submissions.mjs')
 assert.equal(validate(fields).email,'hr@example.org')
 for(const bad of [{consent:''},{apply:'javascript:alert(1)'},{apply:'https://usr:pass@example.org/'},{city:'Toronto'},{website:'spam'},{title:'x'.repeat(121)}]){
   assert.throws(()=>validate({...fields,...bad}))
 }
 const out=publicJob({...fields,id:'demo',status:'pending',created:1,expires:10})
 assert.equal(out.email,undefined)
 assert.equal(out.status,undefined)
 assert.equal(out.apply,fields.apply)
})
test('public and protected HTTP routes never return admin records without authorization',async()=>{
 const {makeApp}=await import('./submission-app.mjs')
 const url='https://jobs.rockyu.ca'
 let submitted=0, changed=0
 const store={submit:async d=>{submitted++;assert.equal(d.email,'hr@example.org');return true},
 public:async()=>[], list:async()=>[], action:async()=>{changed++;return true}}
 const env={ACCESS_TEAM:'example.cloudflareaccess.com',OWNER_EMAIL:'owner@example.test',ACCESS_AUD:'test',SUBMISSION_RL:{limit:async()=>({success:true})},SUBMISSIONS:{getByName:()=>store}}
 const app=makeApp(async c=>c.req.header('x-test-owner')==='yes')
 const post=(path,data,owner=false,origin=url)=>app.request(url+path,{method:'POST',headers:{Origin:origin,'X-Test-Owner':owner?'yes':'no','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(data)},env)
 assert.equal((await app.request(url+'/moderation',{},env)).status,403)
 assert.equal((await app.request(url+'/employers',{},{})).status,503)
 assert.equal((await post('/employers',fields,false,'https://evil.test')).status,403)
 assert.equal((await post('/employers',fields)).status,303)
 assert.equal(submitted,1)
 assert.equal((await post('/moderation',{id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',action:'approve'})).status,403)
 assert.equal((await post('/moderation',{id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',action:'approve'},true)).status,303)
 assert.equal(changed,1)
 const closed=await makeApp().request(url+'/moderation',{},env)
 assert.equal(closed.status,403)
})

test('approved delivery notice is listed, has a share URL, and ends after its publication period',async()=>{
 const {makeApp}=await import('./submission-app.mjs')
 const station='https://jobs.rockyu.ca/employer-jobs'
 const holder={SUBMISSIONS:{getByName:()=>({public:async()=>[]})}}
 const app=makeApp(undefined,()=>Date.parse('2026-12-20T10:05:00Z'))
 const list=await (await app.request(station,{},holder)).text()
 assert.match(list,/href="\/employer-jobs\?job=laogao-delivery"/)
 const detail=await app.request(station+'?job=laogao-delivery',{},holder)
 assert.equal(detail.status,200)
 const html=await detail.text()
 for(const field of ['老高配送公司','蒙特利尔','Sherbrooke','Granby','Chambly','Farnham','Brossard','全职','兼职','按件计酬','普通汽车驾照','自备车辆','CACN2025']) assert.ok(html.includes(field),field)
 const expired=makeApp(undefined,()=>Date.parse('2027-01-20T01:00:00Z'))
 assert.equal((await expired.request(station+'?job=laogao-delivery',{},holder)).status,410)
 assert.doesNotMatch(await (await expired.request(station,{},holder)).text(),/laogao-delivery|CACN2025/)
})
