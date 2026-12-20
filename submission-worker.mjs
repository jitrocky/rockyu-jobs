import {DurableObject} from 'cloudflare:workers'
import app from './submission-app.mjs'
import {RETENTION,publicJob} from './submissions.mjs'
const now=()=>Math.floor(Date.now()/1000)
export class Submissions extends DurableObject {
 constructor(ctx,env){
   super(ctx,env)
   this.sql=ctx.storage.sql
   this.sql.exec('CREATE TABLE IF NOT EXISTS submissions (id TEXT PRIMARY KEY,status TEXT NOT NULL,created INTEGER NOT NULL,published INTEGER,expires INTEGER NOT NULL,company TEXT NOT NULL,title TEXT NOT NULL,city TEXT NOT NULL,kind TEXT NOT NULL,pay TEXT NOT NULL,email TEXT NOT NULL,apply TEXT NOT NULL,description TEXT NOT NULL)')
   this.sql.exec('CREATE INDEX IF NOT EXISTS submission_lookup ON submissions (status,expires,created)')
 }
 clean(){this.sql.exec('DELETE FROM submissions WHERE expires <= ?',now())}
 async maintain(){
   const next=this.sql.exec('SELECT MIN(expires) AS expiry FROM submissions').one().expiry
   if(next)await this.ctx.storage.setAlarm(next*1000)
   else await this.ctx.storage.deleteAlarm()
 }
 async alarm(){this.clean();await this.maintain()}
 async submit(d){
   this.clean()
   if(this.sql.exec("SELECT count(*) AS n FROM submissions WHERE status='pending'").one().n>=100)return false
   const t=now()
   this.sql.exec("INSERT INTO submissions VALUES (?,'pending',?,NULL,?,?,?,?,?,?,?,?,?)",crypto.randomUUID(),t,t+RETENTION,d.company,d.title,d.city,d.kind,d.pay,d.email,d.apply,d.description)
   await this.maintain()
   return true
 }
 public(){
   return this.sql.exec("SELECT id,company,title,city,kind,pay,apply,description,published,expires FROM submissions WHERE status='published' AND expires>? ORDER BY published DESC LIMIT 100",now()).toArray().map(publicJob)
 }
 list(){return this.sql.exec("SELECT * FROM submissions WHERE expires>? ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END,created DESC LIMIT 200",now()).toArray()}
 async action(id,action){
   const t=now(),pending=action!=='remove'
   const changed=action==='approve'
     ?this.sql.exec("UPDATE submissions SET status='published',published=?,expires=? WHERE id=? AND status='pending' AND expires>? RETURNING id",t,t+RETENTION,id,t).toArray()
     :this.sql.exec('DELETE FROM submissions WHERE id=? AND status=? AND expires>? RETURNING id',id,pending?'pending':'published',t).toArray()
   await this.maintain()
   return changed.length===1
 }
}
export default app
