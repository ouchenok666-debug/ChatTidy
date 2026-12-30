const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER || 'chrome',headless:true})
 try {
 const p=await browser.newPage()
 p.setDefaultTimeout(3500)
 p.on('pageerror',console.error)
 await p.route('https://chatgpt.com/**',r=>r.fulfill({contentType:'text/html',body:'<html lang="zh-CN"><nav><ul></ul></nav>'}))
 await p.goto('https://chatgpt.com/')
 await p.evaluate(()=>{
   const saved={}
   window.chrome={storage:{local:{get:async()=>({...saved}),set:async o=>Object.assign(saved,o),remove:async k=>delete saved[k]},onChanged:{addListener(){},removeListener(){}}}}
   const attach=Element.prototype.attachShadow
   Element.prototype.attachShadow=function(){return attach.call(this,{mode:'open'})}
   for(const [i,name] of ['山海','山海','清单','笔记','测试'].entries()){
    const li=document.createElement('li')
    li.innerHTML='<a href="/c/abcd1234-'+i+'">'+name+'</a><button aria-haspopup="menu" aria-controls="actions">•••</button>'
    const anchor=li.querySelector('a')
    const overlay=anchor.cloneNode(false)
    const nested=document.createElement('div')
    nested.append(anchor)
    li.prepend(overlay,nested)
    li.querySelector('button').ariaLabel='聊天操作'
    li.querySelector('button').onpointerdown=()=>{
      const menu=document.createElement('div')
      menu.id='actions'
      menu.role='menu'
      menu.onkeydown=e=>{if(e.key==='Escape')menu.remove()}
      for(const label of ['归档','删除']){
        const item=document.createElement('button')
        item.role='menuitem'
        item.textContent=label
        item.onclick=()=>{
          menu.remove()
          if(label==='归档'){li.remove();return}
          const dialog=document.createElement('div')
          dialog.role='dialog'
          dialog.innerHTML='<strong>'+(window.wrong?'其他':name)+'</strong><button>删除</button>'
          dialog.querySelector('button').onclick=()=>{li.remove();dialog.remove()}
          document.body.append(dialog)
        }
        menu.append(item)
      }
      document.body.append(menu)
    }
    document.querySelector('ul').append(li)
   }
 })
 const inject=()=>p.addScriptTag({path:__dirname+'/panel.js'})
 await inject()
 const click=id=>p.locator('#'+id).click()
 const rows=p.locator('article')
 await click('probe')
 await p.waitForSelector('aside:has-text("已找到对应")')
 assert.equal(await p.locator('nav li').count(),5)
 assert.equal(await p.locator('[role=dialog]').count(),0)
 await rows.first().locator('button').click()
 await click('close')
 await inject()
 await p.evaluate(()=>document.addEventListener('keydown',e=>{if(e.key==='4')e.preventDefault()},true))
 await click('all')
 await click('remove')
 assert.equal(await p.innerText('#go'),'永久删除 4 条')
 assert(!await p.isChecked('#withFiles'))
 await click('verify')
 await click('withFiles')
 assert(await p.isDisabled('#go'))
 assert(!await p.isChecked('#verify'))
 assert.equal(await p.innerText('#go'),'删除聊天及文件')
 assert(await p.isDisabled('#go'))
 await click('verify')
 assert(await p.isEnabled('#go'))
 await click('back')
 await click('remove')
 assert(await p.isDisabled('#go'))
 await click('back')
 assert.equal(await p.locator('nav li').count(),5)
 await click('remove')
 assert(!await p.isChecked('#withFiles'))
 await click('withFiles')
 await click('verify')
 await click('go')
 await p.waitForSelector('aside:has-text("网页未提供")')
 assert.equal(await p.locator('nav li').count(),5)
 await p.evaluate(()=>document.querySelector('[role=dialog]').remove())
 await p.fill('#search','山海')
 await click('all')
 assert.equal(await p.locator('article input:checked').count(),1)
 await click('flip')
 assert.equal(await p.locator('article input:checked').count(),0)
 await click('all')
 await click('remove')
 assert(await p.isDisabled('#go'))
 await click('verify')
 await click('go')
 await p.waitForSelector('aside:has-text("侧栏已移除 1 / 1")')
 assert.equal(await p.locator('nav a').first().getAttribute('href'),'/c/abcd1234-0')
 await p.fill('#search','')
 await click('all')
 await click('archive')
 await click('go')
 await p.waitForSelector('nav li:nth-child(4)',{state:'detached'})
 await click('stop')
 await p.waitForSelector('aside:has-text("操作中止")')
 assert.equal(await p.locator('nav li').count(),3)
 await p.evaluate(()=>window.wrong=true)
 await click('all')
 await click('remove')
 assert(await p.isDisabled('#go'))
 await click('verify')
 await click('go')
 await p.waitForSelector('aside:has-text("网页删除提示与聊天标题不一致")')
 assert.equal(await p.locator('nav li').count(),3)
 await p.evaluate(()=>document.querySelector('[role=dialog]').remove())
 await click('all')
 await click('archive')
 await click('go')
 await p.waitForSelector('aside:has-text("侧栏已移除 2 / 2")',{timeout:7000})
 assert.equal(await p.locator('nav li').count(),1)
 await p.evaluate(()=>window.wrong=false)
 const setupFiles=async withFiles=>p.evaluate(withFiles=>{
    const ul=document.querySelector('ul')
    for (let i=0;i<4;i++) {
      const li=document.createElement('li')
      li.innerHTML='<a href="/c/mock0000-'+i+'">模拟'+i+'</a><button aria-haspopup="menu" aria-controls="testmenu">菜单</button>'
      const anchor=li.querySelector('a')
    const overlay=anchor.cloneNode(false)
    const nested=document.createElement('div')
    nested.append(anchor)
    li.prepend(overlay,nested)
    li.querySelector('button').ariaLabel='聊天操作'
    li.querySelector('button').onpointerdown=()=>{
        const menu=document.createElement('div')
        menu.id='testmenu'
        menu.role='menu'
        menu.innerHTML='<button role="menuitem">删除</button>'
        menu.firstChild.onclick=()=>{
          menu.remove()
          const dialog=document.createElement('div')
          dialog.role='dialog'
          dialog.setAttribute('aria-describedby','notice')
          dialog.innerHTML='<p hidden id="notice">这将永久删除“模拟'+i+'”。此操作无法撤销。</p><label><input type="checkbox" checked>同时删除在此聊天中上传或创建的文件</label><button>删除聊天</button>'
          if(i%2) dialog.querySelector('input').checked=false
          if(i===2){
            const input=dialog.querySelector('input')
            input.hidden=true
            const custom=document.createElement('button')
            custom.role='checkbox'
            custom.textContent='选项'
            custom.setAttribute('aria-checked',String(input.checked))
            custom.onclick=()=>{input.checked=!input.checked;custom.setAttribute('aria-checked',String(input.checked))}
            input.after(custom)
          }
          dialog.lastChild.onclick=()=>{if(dialog.querySelector('input').checked===withFiles){li.remove();dialog.remove()}}
          document.body.append(dialog)
        }
        document.body.append(menu)
      }
      ul.append(li)
    }
 },withFiles)
 for(const withFiles of [false,true]){
 await setupFiles(withFiles)
 await click('refresh')
 await click('all')
 await click('remove')
 assert(await p.isDisabled('#go'))
 assert(!await p.isChecked('#withFiles'))
 if(withFiles) await click('withFiles')
 await click('verify')
 await click('go')
 await p.waitForSelector('aside:has-text("侧栏已移除 4 / 4")',{timeout:12000})
 assert.equal(await p.locator('nav li').count(),1)
 console.log('4/4 PASS withFiles=',withFiles)
 }
 console.log('通过：保护、同名、筛选、反选、删除确认、停止、错配拦截、批量归档')
 } finally {await browser.close()}
})()
