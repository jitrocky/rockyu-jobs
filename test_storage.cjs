const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {readFileSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
test('SQLite queue withholds pending jobs and email; publish and remove work',async()=>{
 const src=readFileSync('submission-worker.mjs','utf8')
   .replace("import {DurableObject} from 'cloudflare:workers'","class DurableObject { constructor(ctx){this.ctx=ctx} }")
   .replaceAll(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+pathToFileURL(process.cwd()+'/'+p).href+"'")
 const {Submissions}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
 const db=new DatabaseSync(':memory:')
 const sql={exec(query,...args){
  const statement=db.prepare(query)
  if(/^(SELECT|.*RETURNING)/i.test(query)){
   const rows=statement.all(...args);return {one:()=>rows[0],toArray:()=>rows}
  }
  statement.run(...args)
 }}
 const o=new Submissions({storage:{sql,setAlarm:async()=>{},deleteAlarm:async()=>{}}},{})
 const job={company:'Fixture',title:'测试岗位',city:'Brossard',kind:'全职',pay:'',email:'private@example.test',apply:'https://example.test/job',description:'测试岗位'}
 assert.equal(await o.submit(job),true)
 assert.deepEqual(o.public(),[])
 const row=o.list()[0];assert.equal(row.email,job.email)
 assert.equal(await o.action(row.id,'approve'),true)
 const live=o.public()[0];assert.equal(live.title,job.title);assert.equal(live.email,undefined)
 assert.equal(await o.action(row.id,'approve'),false)
 assert.equal(await o.action(row.id,'remove'),true)
 assert.equal(o.public().length,0)
 assert.equal(await o.submit(job),true)
 const id=o.list()[0].id
 assert.equal(await o.action(id,'reject'),true)
 assert.equal(o.list().length,0)
 assert.equal(await o.submit(job),true)
 db.prepare('UPDATE submissions SET expires=0').run()
 assert.equal(o.public().length,0)
 await o.alarm()
 assert.equal(db.prepare('SELECT count(*) AS n FROM submissions').get().n,0)
})
