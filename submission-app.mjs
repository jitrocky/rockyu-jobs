import {Hono} from 'hono'
import {bodyLimit} from 'hono/body-limit'
import {createRemoteJWKSet,jwtVerify} from 'jose'
import {validate,cities,kinds} from './submissions.mjs'
const SITE='https://jobs.rockyu.ca'
const deliveryPath='/employer-jobs?job=laogao-delivery'
const deliveryExpiry=Date.parse('2027-01-19T10:02:00Z')
const deliveryTitle='老高配送公司｜招聘快递配送司机'
const deliveryAreas='蒙特利尔、Sherbrooke（舍布鲁克）、Granby、Chambly、Farnham、Brossard（布罗萨尔）'
function deliveryNotice(){
 return page(deliveryTitle,'<p><a href="/employer-jobs">← 返回本地商家招聘</a></p><article aria-label="职位详情"><p>老高配送公司承接快递包裹配送业务，现招聘配送司机。</p><dl><dt><strong>配送区域</strong></dt><dd>'+esc(deliveryAreas)+'</dd><dt><strong>工作类型与计酬</strong></dt><dd>全职、兼职均可，按件计酬。</dd><dt><strong>应聘要求</strong></dt><dd>须持有效普通汽车驾照，并自备车辆。</dd></dl><p>报名请加微信 <strong>CACN2025</strong>，备注「应聘配送司机」。</p></article>')
}
let teamKeys
function ready(env){return Boolean(env.ACCESS_AUD&&env.OWNER_EMAIL&&/^[a-z0-9-]+\.cloudflareaccess\.com$/i.test(env.ACCESS_TEAM??''))}
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x])
function options(v){return v.map(x=>'<option>'+esc(x)+'</option>').join('')}
const page=(title,content)=>'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+' | 蒙城就业通</title><link rel="stylesheet" href="/employer.css"><body><main><a href="/">← 蒙城就业通</a><h1>'+esc(title)+'</h1>'+content+'</main></body></html>'
function form(accepted){
 return page('商家投稿', (accepted?'<p class="good" role="status">投稿已收到，审核通过后才会显示。</p>':'')+'<p>面向大蒙特利尔本地雇主。请提供真实职位和可公开的申请链接，不要填写求职者资料。</p><form method="post" action="/employers"><div class="cols"><label>商家名称<input name="company" required maxlength="120"></label><label>职位<input name="title" required maxlength="120"></label><label>地区<select name="city" required><option value="">请选择</option>'+options(cities)+'</select></label><label>工作类型<select name="kind" required><option value="">请选择</option>'+options(kinds)+'</select></label><label>薪资（可选）<input name="pay" maxlength="80" placeholder="例如 C$20 / 小时"></label><label>审核联系邮箱（不公开）<input name="email" type="email" required maxlength="180"></label></div><label>公开申请链接<input name="apply" type="url" required maxlength="300" placeholder="https://…"></label><label>工作内容及要求<textarea name="description" required maxlength="1100" rows="5"></textarea></label><div hidden><label>网址<input name="website" tabindex="-1" autocomplete="off"></label></div><label class="consent"><input name="consent" type="checkbox" value="yes" required> 我代表雇主投稿，并同意审核通过后公开职位资料；审核邮箱不公开。</label><button type="submit">提交审核</button></form><p class="small">投稿不会自动上架。不收录要求求职者预付押金或费用的职位。<a href="/employer-jobs">查看已发布职位</a></p>')
}
function attrs(j){
 return '<p class="small">'+esc(j.city)+' · '+esc(j.kind)+(j.pay?' · '+esc(j.pay):'')+'</p><p class="description">'+esc(j.description)+'</p><a rel="noopener noreferrer nofollow ugc" target="_blank" href="'+esc(j.apply)+'">打开雇主申请链接 ↗</a>'
}
async function isOwner(c) {
 const token=c.req.header('Cf-Access-Jwt-Assertion')
 if(!token||!ready(c.env)||c.req.url.startsWith('http:'))return false
 const team='https://'+c.env.ACCESS_TEAM
 try{
  if(!teamKeys||teamKeys.team!==team)teamKeys={team,keys:createRemoteJWKSet(new URL('/cdn-cgi/access/certs',team))}
  const {payload}=await jwtVerify(token,teamKeys.keys,{issuer:team,audience:c.env.ACCESS_AUD,algorithms:['RS256'],requiredClaims:['exp','iat','email']})
  return payload.email===c.env.OWNER_EMAIL
 }catch{return false}
}
export function makeApp(auth=isOwner,now=Date.now){
 const a=new Hono()
 const book=c=>c.env.SUBMISSIONS.getByName('employer-jobs-v1')
 const rejectOrigin=async(c,n)=>c.req.header('Origin')===SITE?await n():c.text('请求来源无效',403)
 const intakeReady=async(c,next)=>ready(c.env)?await next():c.text('投稿暂未开放。',503)
 const limitBody=bodyLimit({maxSize:12288,onError:c=>c.text('提交内容过长。',413)})
 a.use('*',async(c,n)=>{
   await n()
   c.header('X-Content-Type-Options','nosniff')
   c.header('Content-Security-Policy',"default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
   // Preserve the same-origin POST Origin header while still omitting cross-site referrers.
   c.header('Referrer-Policy','same-origin')
   c.header('X-Robots-Tag','noindex')
   c.header('Cache-Control','no-store')
 })
 a.get('/employers',intakeReady,c=>c.html(form(c.req.query('submitted')==='1')))
 a.post('/employers',intakeReady,rejectOrigin,limitBody,async c=>{
   const ip=c.req.header('CF-Connecting-IP')||'unknown'
   const r=await c.env.SUBMISSION_RL.limit({key:ip})
   if(!r.success)return c.text('提交太频繁，请稍后再试。',429)
   let submission
   try{submission=validate(await c.req.parseBody())}catch(error){return c.html(page('投稿没有提交','<p>'+esc(error.message)+'</p><p>点浏览器「返回」修改资料再提交。</p>'),400)}
   if(!await book(c).submit(submission))return c.html(page('暂时不能提交','<p>待审核数量已达上限，请稍后再试。</p>'),503)
   return c.redirect('/employers?submitted=1',303)
 })
 a.get('/api/employer-jobs',async c=>{
   const jobs=await book(c).public()
   const pinned=now()<deliveryExpiry?[{id:'laogao-delivery',company:'老高配送公司',title:'招聘快递配送司机',city:'大蒙特利尔',kind:'全职或兼职',pay:'按件计酬',href:deliveryPath}]:[]
   return c.json({jobs:[...pinned,...jobs.map(j=>({id:j.id,company:j.company,title:j.title,city:j.city,kind:j.kind,pay:j.pay,href:'/employer-jobs'}))]})
 })
 a.get('/employer-jobs',async c=>{
   const open=now()<deliveryExpiry
   if(c.req.query('job')==='laogao-delivery'){
    return open?c.html(deliveryNotice()):c.html(page('本帖展示已结束','<p><a href="/employer-jobs">查看其他商家招聘</a></p>'),410)
   }
   const pinned=open?'<article><h2>'+esc(deliveryTitle)+'</h2><p class="small">全职或兼职 · 按件计酬</p><p>'+esc(deliveryAreas)+'</p><a href="'+deliveryPath+'">查看详情与报名方式 ↗</a></article>':''
   const jobs=await book(c).public()
   const list=pinned+jobs.map(j=>'<article><h2>'+esc(j.title)+'</h2><b>'+esc(j.company)+'</b>'+attrs(j)+'</article>').join('')
   return c.html(page('本地商家招聘','<p>请按各职位注明的方式报名，不要预付费用。</p><p><a href="/employers">我是雇主，提交职位</a></p>'+(list||'<p>暂时没有已发布的商家投稿。</p>')))
 })
 a.use('/moderation',async (c,n)=>{
   if(!await auth(c))return c.text('仅限管理员。',403)
   await n()
 })
 a.get('/moderation',async c=>{
   const jobs=await book(c).list()
   const labels={pending:'待审核',published:'已发布',expired:'已到期'}
   const list=jobs.map(j=>'<article><h2>'+esc(j.title)+'</h2><b>'+esc(j.company)+'</b><p class="small">'+esc(labels[j.status]??j.status)+' · 审核联系：'+esc(j.email)+'</p>'+attrs(j)+(j.status==='pending'||j.status==='published'?'<form method="post" action="/moderation"><input type="hidden" name="id" value="'+esc(j.id)+'">'+(j.status==='pending'?'<button name="action" value="approve">审核通过并发布</button> <button class="secondary" name="action" value="reject">拒绝</button>':'<button class="secondary" name="action" value="remove">下架</button>')+'</form>':'')+'</article>').join('')
   return c.html(page('商家投稿审核','<p>通过后职位公开 30 天。拒绝或下架后立即不对外展示。</p>'+(list||'<p>暂时没有待审核或已发布的职位。</p>')))
 })
 a.post('/moderation',rejectOrigin,limitBody,async c=>{
   const {action,id}=await c.req.parseBody()
   if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||!['approve','reject','remove'].includes(action))return c.text('操作无效。',400)
   if(!await book(c).action(id,action))return c.text('职位状态已变化，请回列表刷新。',409)
   return c.redirect('/moderation',303)
 })
 a.onError((e,c)=>{console.error('Employer submission failed:',e.name); return c.text('暂时无法处理，请稍后重试。',503)})
 return a
}
export default makeApp()
