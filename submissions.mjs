export const cities=['Montréal','Laval','Brossard','Longueuil','Boucherville','Saint-Lambert','Candiac','La Prairie','Terrebonne','Dorval','Pointe-Claire','Saint-Laurent','Anjou','Lachine','Kirkland','Saint-Hubert','Châteauguay','Other Greater Montréal']
export const kinds=['全职','兼职','临时 / 合同','实习']
export const RETENTION=30*86400
function str(v,n,min=1){
 if(typeof v!=='string')throw new Error('请检查必填项。')
 const s=v.trim()
 if(s.length<min||s.length>n||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s))throw new Error('请检查必填项和字数。')
 return s
}
export function validate(body){
 if(body.consent!=='yes'||body.website)throw new Error('请确认有权发布，并同意审核。')
 const company=str(body.company,120),title=str(body.title,120),city=str(body.city,60),kind=str(body.kind,30)
 if(!cities.includes(city)||!kinds.includes(kind))throw new Error('请选择蒙特利尔地区和岗位类型。')
 const pay=str(body.pay??'',80,0),email=str(body.email,180).toLowerCase()
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('请填写有效的审核联系邮箱。')
 const raw=str(body.apply,300)
 let site
 try{site=new URL(raw)}catch{throw new Error('请填写 HTTPS 申请链接。')}
 if(site.protocol!=='https:'||site.username||site.password||!site.hostname.includes('.')||site.port)throw new Error('请填写公开的 HTTPS 申请链接。')
 return {company,title,city,kind,pay,email,apply:site.href,description:str(body.description,1100)}
}
export function publicJob(x){
 const {id,company,title,city,kind,pay,apply,description,published,expires}=x
 return {id,company,title,city,kind,pay,apply,description,published,expires}
}
