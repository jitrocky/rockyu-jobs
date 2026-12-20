const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
let source
const exact='https://www.jobbank.gc.ca/jobsearch/jobsearch?searchstring=commis%20de%20cuisine&locationstring=Brossard%2C%20QC'
function fixture(userAgent,clipboard,execCommand){
 source ??= fs.readFileSync('dist/wechat-links.js','utf8')
 const make=tag=>({tag,style:{},children:[],attrs:{},append(...x){this.children.push(...x)},before(x){this.beforeNode=x},after(x){this.afterNode=x},setAttribute(k,v){this.attrs[k]=v},focus(){},select(){},remove(){this.removed=true}})
 const note=make('p');note.hidden=true
 const link=make('a');link.href=exact;link.parentElement={id:'links'}
 const internal=make('a');internal.href='https://jobs.rockyu.ca/#tools'
 const root=make('section');root.querySelectorAll=()=>[link,internal]
 const document={querySelectorAll:s=>s==='[data-wechat-tip]'?[note]:[root],createElement:make,body:make('body'),execCommand}
 const ctx={document,navigator:{userAgent,clipboard},URL,location:{origin:'https://jobs.rockyu.ca'},MutationObserver:class{observe(){}}}
 vm.runInNewContext(source,ctx)
 return {note,link,internal}
}
test('normal browsers retain unmodified links',()=>{
 const t=fixture('Android Chrome')
 assert.equal(t.note.hidden,true)
 assert.equal(t.link.beforeNode,undefined)
})
test('WeChat gets the hint and can copy the exact filtered Job Bank URL',async()=>{
 let copied
 const t=fixture('Android MicroMessenger/8.0',{writeText:async x=>{copied=x}})
 assert.equal(t.note.hidden,false)
 assert.equal(t.internal.afterNode,undefined)
 const button=t.link.beforeNode.children[1].children[0]
 await button.onclick()
 assert.equal(copied,exact)
 assert.equal(button.textContent,'已复制')
 assert.equal(t.link.href,exact)
})
test('on clipboard denial, show the full selectable link',async()=>{
 const t=fixture('MicroMessenger/8.0',{writeText:async()=>{throw Error('denied')}},()=>false)
 const box=t.link.beforeNode.children[1]
 await box.children[0].onclick()
 assert.equal(box.children[2].value,exact)
 assert.equal(box.children[2].attrs['aria-label'],'长按复制这个网址')
})
