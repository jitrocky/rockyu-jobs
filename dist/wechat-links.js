(()=>{
  if(!/MicroMessenger/i.test(navigator.userAgent)) return
  for(const tip of document.querySelectorAll('[data-wechat-tip]')) tip.hidden=false
  const done=new WeakSet()
  function copyField(url){
    const input=document.createElement('input')
    input.type='url';input.readOnly=true;input.value=url
    input.setAttribute('aria-label','长按复制这个网址')
    return input
  }
  async function copy(url){
    if(navigator.clipboard?.writeText){
      try{await navigator.clipboard.writeText(url);return true}catch{}
    }
    const field=copyField(url)
    field.style.cssText='position:fixed;left:0;top:0;opacity:0;pointer-events:none'
    document.body.append(field)
    try{field.focus();field.select();return Boolean(document.execCommand?.('copy'))}
    catch{return false}finally{field.remove()}
  }
  function scan(root){
    for(const link of root.querySelectorAll('a[href]')){
      if(done.has(link))continue
      const u=new URL(link.href)
      if(u.protocol!=='https:'||u.origin===location.origin||u.username||u.password)continue
      done.add(link)
      const sibling=document.createElement('div')
      sibling.className='wx-copy-tools'
      const button=document.createElement('button')
      button.type='button';button.textContent='复制链接'
      const status=document.createElement('span')
      status.setAttribute('role','status')
      let manual
      button.onclick=async()=>{
        if(await copy(link.href)){
          button.textContent='已复制'
          status.textContent='可粘贴到手机浏览器打开。'
          if(manual){manual.remove();manual=null}
        }else{
          status.textContent='请长按下面的网址复制。'
          if(!manual){manual=copyField(link.href);sibling.append(manual)}
          manual.focus();manual.select()
        }
      }
      sibling.append(button,status)
      if(['links','localList','communityLinks','officialCareerLinks'].includes(link.parentElement.id)){
        const row=document.createElement('div')
        row.className='wx-link-row'
        link.before(row);row.append(link,sibling)
      }else{link.after(sibling)}
    }
  }
  for(const root of document.querySelectorAll('#localList,#links,#feed,#tools,#communityLinks,#officialCareerLinks')){
    scan(root)
    new MutationObserver(()=>scan(root)).observe(root,{subtree:true,childList:true})
  }
})()
