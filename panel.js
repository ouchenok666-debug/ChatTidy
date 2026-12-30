(async () => {
  'use strict'
  if (globalThis.tidyPanel?.isConnected) return
  const host = document.createElement('div')
  globalThis.tidyPanel = host
  host.style.cssText = 'all:initial;position:fixed;right:14px;top:4vh;z-index:2147483646;pointer-events:auto'
  const root = host.attachShadow({mode:'closed'})
  const zh=/^zh/i.test(document.documentElement.lang || navigator.language)
  const t=(cn,en)=>zh?cn:en
  // Only static markup goes here. Conversation titles are always text nodes.
  root.innerHTML = `<style>
    *{box-sizing:border-box}section{width:min(480px,95vw);max-height:92vh;background:#fafbf9;color:#182b2b;
    box-shadow:0 14px 64px #12343638;border:1px solid #d6e0dc;border-radius:20px;padding:20px;
    font:14px/1.55 system-ui,sans-serif;display:flex;flex-direction:column;gap:12px;overflow:auto;color-scheme:light}
    header,footer,.tools,label,article{display:flex;align-items:center;gap:8px}
    header{font-weight:700;font-size:19px}small{color:#566f6d;font-size:12px;font-weight:400}
    .push{margin-left:auto}button,input{font:inherit;color:inherit}
    button{background:#edf1ef;border:none;padding:7px 11px;border-radius:9px;cursor:pointer;white-space:nowrap}
    button:hover{filter:brightness(.94)}button:disabled{opacity:.43;cursor:default}
    input:not([type=checkbox]){padding:10px 12px;border:1px solid #ccd9d3;border-radius:10px;background:white;width:100%}
    input[type=checkbox]{width:17px;height:17px;accent-color:#006c5e;flex-shrink:0}
    main{overflow:auto;max-height:45vh;min-height:60px}article{border-bottom:1px solid #e1e9e4;padding:9px 0}
    label{flex:1;cursor:pointer;overflow-wrap:anywhere;min-width:0}
    .locked{color:#866119;background:#fff0cb}.ok{background:#006c5e;color:white}.bad{color:#ac2924;background:#ffe7e5}
    .tools{flex-wrap:wrap;font-size:13px}aside{font-size:13px;color:#435e59;white-space:pre-line;overflow-wrap:anywhere}
    [hidden]{display:none!important}footer{flex-wrap:wrap}#count{font-weight:600}
  </style><section aria-label="${t("整理对话", "Organize chats")}">
  <header>${t("拾简", "ChatTidy")} <small> / ${t("对话整理", "Chat manager")}</small><button class="push" id="close" aria-label="${t("关闭", "Close")}">×</button></header>
  <small>${t("仅显示网页侧栏已加载的对话。展开侧栏、向下滚动后可刷新。切换筛选会清空勾选。", "Only loaded chats are shown. Scroll the sidebar and refresh to see more. Filtering or refreshing clears your selection.")}</small>
  <input type="search" placeholder="${t("按标题搜索", "Filter by title")}" id="search">
  <div class="tools"><button id="all">${t("全选", "Select all")}</button><button id="flip">${t("反选", "Invert")}</button><button id="clear">${t("清空勾选", "Clear")}</button><button id="probe" title="${t("只打开一条聊天的菜单，检查能否识别删除入口，不执行删除", "Check one chat menu without deleting anything")}">${t("检查菜单", "Check menu")}</button><button class="push" id="refresh">${t("刷新", "Refresh")}</button></div>
  <main></main><aside role="status"></aside>
  <label id="fileRow" hidden style="flex:none;padding:6px 10px"><input type="checkbox" id="withFiles" autocomplete="off"><span>${t("同时删除这些聊天中上传或创建的文件", "Also delete files uploaded or created in these chats")}</span></label>
  <label id="ack" hidden style="flex:none;background:#fff2ef;padding:10px;border-radius:9px"><input type="checkbox" id="verify" autocomplete="off"><span id="warning"></span></label>
  <footer><span id="count"></span><button class="push ok" id="archive">${t("归档", "Archive")}</button><button class="bad" id="remove">${t("删除", "Delete")}</button>
  <button hidden class="push" id="back">${t("返回", "Back")}</button><button hidden id="go">${t("确认", "Confirm")}</button><button hidden class="push" id="stop">${t("停止后续操作", "Stop batch")}</button></footer></section>`
  const $ = s => root.querySelector(s)
  const el = (tag, value) => {
    const node = document.createElement(tag)
    if (value != null) node.textContent = value
    return node
  }
  root.addEventListener('click',event=>{
    if (!event.isTrusted) event.stopImmediatePropagation()
  },true)
  for (const type of ['keydown','keyup','keypress']) root.addEventListener(type, e=>e.stopPropagation())
  const status = $('aside'), verify = $('#verify'), list = $('main')
  const clean = s => s.replace(/\s+/g,' ').trim()
  const visible = n => n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden'
  const query = (selector, parent=document) => [...parent.querySelectorAll(selector)].filter(visible)
  const key = id => 'locked.' + id
  const selected = new Set()
  let items=[], locks={}, mode='', batch=[], running=false, stop=false
  function scan() {
    const found = new Map()
    for (const a of query('nav a[href*="/c/"],aside a[href*="/c/"],#stage-slideover-sidebar a[href*="/c/"],[data-testid="history"] a[href*="/c/"]')) {
      const id = a.pathname.match(/\/c\/([a-z0-9-]{8,})\/?$/i)?.[1]
      if (!id || a.origin !== location.origin) continue
      const title = clean((a.querySelector('[dir="auto"]') || a).innerText)
      if (!title) continue
      const entry = {id,title,a}
      if (found.has(id)) entry.duplicate=true
      found.set(id,entry)
    }
    return [...found.values()]
  }
  const filtered = () => items.filter(x=>x.title.toLowerCase().includes($('#search').value.trim().toLowerCase()))
  const locked = x => !!locks[key(x.id)] || x.duplicate
  function count() {
    $('#count').textContent = mode ? t("待", "Review \u00b7 ")+mode+' '+batch.length+t(" 条", "") : t("已选 ", "Selected ")+selected.size+' / '+filtered().length
    $('#archive').disabled = $('#remove').disabled = !selected.size
  }
  function draw() {
    list.replaceChildren()
    for (const x of mode ? batch : filtered()) {
      const row=el('article'), label=el('label')
      if (!mode) {
        const box=el('input'), pin=el('button',x.duplicate?t("重复项", "Duplicate"):locked(x)?t("已保护", "Protected"):t("保护", "Protect"))
        box.type='checkbox'
        box.disabled=!!locked(x)
        box.checked=selected.has(x.id)
        box.onchange=()=>{box.checked?selected.add(x.id):selected.delete(x.id);count()}
        pin.className=locked(x)?'locked':''
        pin.disabled=!!x.duplicate
        pin.onclick=async()=>{
          selected.delete(x.id)
          pin.disabled=true
          try {
            if (locked(x)) await chrome.storage.local.remove(key(x.id))
            else await chrome.storage.local.set({[key(x.id)]:true})
            await reloadLocks()
          } catch {status.textContent=t("保护设置保存失败，请刷新网页。", "Could not save protection. Reload the page.")}
        }
        label.append(box)
        row.append(label,pin)
      } else row.append(label)
      label.append(el('bdi',x.title))
      list.append(row)
    }
    if (!list.childElementCount) list.textContent=items.length?t("没有匹配的标题", "No matching titles."):t("未找到对话。请展开网页侧栏并刷新列表。", "Expand the ChatGPT sidebar and click Refresh.")
    count()
  }
  async function reloadLocks() {
    locks=await chrome.storage.local.get(null)
    if (mode) return
    for (const x of items) if (locked(x)) selected.delete(x.id)
    draw()
  }
  const changed = ()=>reloadLocks().catch(()=>{status.textContent=t("请刷新网页。", "Reload the page.")})
  chrome.storage.onChanged.addListener(changed)
  $('#close').onclick=()=>{
    if (running) return
    chrome.storage.onChanged.removeListener(changed)
    host.remove()
  }
  $('#refresh').onclick=()=>{items=scan();selected.clear();status.textContent='';changed()}
  $('#search').oninput=()=>{selected.clear();draw()}
  $('#clear').onclick=()=>{selected.clear();draw()}
  for (const which of ['all','flip']) $('#'+which).onclick=()=>{
    for (const x of filtered()) if (!locked(x)) {
      if (which==='flip' && selected.has(x.id)) selected.delete(x.id)
      else selected.add(x.id)
    }
    draw()
  }
  function review(action='') {
    mode=action
    batch=mode?items.filter(x=>selected.has(x.id)&&!locked(x)):[]
    for (const selector of ['.tools','#search','#archive','#remove']) $(selector).hidden=!!mode
    $('#back').hidden=$('#go').hidden=!mode
    $('#go').className=mode===t("删除", "Delete")?'bad':'ok'
    $('#go').textContent=t("确认", "Confirm ")+mode
    $('#ack').hidden=mode!==t("删除", "Delete")
    const files=$('#withFiles')
    $('#fileRow').hidden=mode!==t("删除", "Delete")
    files.checked=false
    verify.onchange=()=>{$('#go').disabled=!batch.length || mode===t("删除", "Delete") && !verify.checked}
    files.onchange=()=>{
      verify.checked=false
      if(mode===t("删除", "Delete")){
        $('#warning').textContent=files.checked
          ? t("我确认永久删除这 ", "I understand that deleting ")+batch.length+t(" 条聊天及关联文件，无法撤销。网页没有文件选项时停止。", " chat(s) and their files is permanent. Stop if the file option is missing.")
          : t("我确认永久删除这 ", "I understand that deleting ")+batch.length+t(" 条聊天，保留文件。聊天无法恢复。", " chat(s) is permanent. Keep files.")
        $('#go').textContent=files.checked?t("删除聊天及文件", "Delete chats and files"):t("永久删除 ", "Permanently delete ")+batch.length+t(" 条", "")
      }
      verify.onchange()
    }
    files.onchange()
    status.textContent=mode?t("请逐条核对。", "Review every title. ")+(mode===t("删除", "Delete")?'':t("归档可恢复。", "Archived chats can be restored. "))+t("关联定时任务可能受影响。执行期间请勿操作网页或切换标签。", "Scheduled tasks may pause. Keep this tab active and avoid using the page during the batch."):''
    draw()
    list.scrollTop=0
  }
  $('#archive').onclick=()=>review(t("归档", "Archive"))
  $('#remove').onclick=()=>review(t("删除", "Delete"))
  $('#back').onclick=()=>review()
  $('#stop').onclick=()=>{stop=true;status.textContent=t("正在停止，已提交的操作无法撤回。", "Stopping. Submitted actions cannot be recalled.")}
  const sleep = ms=>new Promise(resolve=>setTimeout(resolve,ms))
  function check(ok,why=t("页面结构变化", "Page layout changed")) {
    if (!ok) throw Error(why)
    if (stop || document.hidden || !host.isConnected) throw Error(t("操作中止", "Batch stopped"))
  }
  async function wait(fn, why) {
    for(let i=0;i<50;i++) {
      check(true)
      const result=fn()
      if (result) return result
      await sleep(100)
    }
    throw Error(why)
  }
  const dialogs=()=>query('[role="dialog"],[role="alertdialog"],dialog[open]')
  const menus=()=>query('[role="menu"]')
  function one(nodes) {return nodes.length===1?nodes[0]:null}
  async function guard(x) {
    const saved=await chrome.storage.local.get(key(x.id))
    check(!saved[key(x.id)],t("对话已受保护", "Chat is protected"))
    const current=scan().find(y=>y.id===x.id)
    check(current && !current.duplicate && current.title===x.title,t("侧栏条目变化，请刷新", "Sidebar changed. Refresh the list"))
    return current.a
  }
  async function act(x,probe=false,withFiles=false) {
    let a=await guard(x)
    check(!dialogs().length && !menus().length,t("请关闭网页菜单和弹窗", "Close all menus and dialogs"))
    a.scrollIntoView({block:'nearest'})
    a.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}))
    await sleep(150)
    a=await guard(x)
    // A single sidebar row may have both an overlay link and a title link.
    // Never walk past a link to a different conversation.
    function findButton(link) {
      for(let row=link;row && !row.matches('nav,aside,ul,ol,body,[role=list]');row=row.parentElement) {
        if(row!==link && [...row.querySelectorAll('a[href*="/c/"]')].some(t=>t.pathname!==link.pathname)) break
        const controls=[...row.querySelectorAll('button,[role="button"]')]
        const byName=controls.filter(b=>/^(聊天操作|对话操作|打开对话选项|chat actions|conversation actions|open conversation options|open chat options)$/i.test(clean(b.ariaLabel||b.title||b.innerText||'')))
        if(byName.length) return one(byName)
        const byRole=controls.filter(b=>b.matches('[data-testid$="-options"],[aria-haspopup="menu"]'))
        if(byRole.length) return one(byRole)
        if(row.matches('li,[role=listitem]')) break
      }
    }
    const trigger=findButton(a)
    check(trigger && trigger.isConnected,t("未找到这条聊天的操作按钮", "Chat menu button not found"))
    trigger.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,button:0,pointerType:'mouse'}))
    await sleep(300)
    if (!menus().length && trigger.getAttribute('aria-expanded')!=='true') {
      check(trigger.isConnected && a===await guard(x))
      trigger.click()
    }
    const menu=await wait(()=>one(menus()),t("未识别对话菜单", "Chat menu not recognized"))
    const belongs=()=>trigger.isConnected && (trigger.getAttribute('aria-controls') ? trigger.getAttribute('aria-controls')===menu.id :
      menu.getAttribute('aria-labelledby') ? menu.getAttribute('aria-labelledby')===trigger.id : trigger.getAttribute('aria-expanded')==='true')
    const deletion=probe || mode===t("删除", "Delete")
    const match=deletion?/^(删除|刪除|Delete)(此对话|聊天|对话| chat| conversation)?$/i:/^(归档|封存|Archive)(聊天|对话| chat| conversation)?$/i
    const matches=n=>{
      const copy=n.cloneNode(true)
      copy.querySelectorAll('kbd,[aria-hidden=true],svg').forEach(node=>node.remove())
      return match.test(clean(copy.textContent)) || match.test(clean(n.innerText))
    }
    const action=one(query('[role="menuitem"]',menu).filter(matches))
    check(action && menu.contains(action) && matches(action),t("未识别菜单操作文字", "Menu item not recognized"))
    check(findButton(await guard(x))===trigger,t("聊天按钮已变化", "Chat button changed"))
    check(belongs(),t("菜单与聊天按钮不匹配", "Menu does not belong to this chat"))
    if (probe) {
      menu.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}))
      return
    }
    action.click()
    if (deletion) {
      const dialog=await wait(()=>one(dialogs()),t("未找到单独的删除确认框", "No unique delete dialog found"))
      const confirm=one(query('button',dialog).filter(matches))
      const titleOK=()=>{
        const ids=(dialog.getAttribute('aria-describedby')||'').split(/\s+/)
        const description=clean(ids.map(id=>document.getElementById(id)?.textContent||'').join(' '))
        const english=['“'+x.title+'”','"'+x.title+'"',x.title].flatMap(name=>
          ['This will permanently delete ','This will delete '].map(start=>start+name+'.'))
        if(/^This will (permanently )?delete /.test(description)) return english.some(line=>description===line||description.startsWith(line+' '))
        const prefix='这将永久删除“'+x.title+'”。'
        if(description.startsWith('这将永久删除“')) return description.startsWith(prefix)
        return [...dialog.querySelectorAll('strong,b,[dir="auto"],span,em,p,div')].some(n=>
          clean(n.textContent).startsWith(prefix) || visible(n)&&clean(n.innerText)===x.title)
      }
      check(confirm,t("未识别删除确认按钮", "Delete button not recognized"))
      check(titleOK(),t("网页删除提示与聊天标题不一致", "Chat title mismatch"))
      const controls=()=>[...dialog.querySelectorAll('input[type=checkbox],[role=checkbox]')]
      const fileLabel=()=>/同时删除在此聊天中上传或创建的文件|also delete (?:the )?files (?:you )?uploaded (?:to |in )?or created in this chat/i.test(clean(dialog.textContent))
      const state=n=>{
        const aria=n.getAttribute('aria-checked')
        if(n.indeterminate||aria==='mixed'||n.dataset.state==='indeterminate') return null
        const values=[]
        if(n.matches('input[type=checkbox]')) values.push(n.checked)
        if(aria==='true'||aria==='false') values.push(aria==='true')
        if(['checked','unchecked'].includes(n.dataset.state)) values.push(n.dataset.state==='checked')
        return values.length && values.every(v=>v===values[0]) ? values[0] : null
      }
      await sleep(350)
      const hasFiles=fileLabel()
      check(!withFiles || hasFiles,t("网页未提供可识别的文件选项，本条未提交", "File option unavailable. Nothing submitted for this chat"))
      const target=()=>{
        const nodes=controls()
        const shown=nodes.filter(visible)
        // Some styled checkboxes include a second native input for form submission.
        return one(shown.filter(n=>n.getAttribute('role')==='checkbox')) || one(shown) || one(nodes)
      }
      const safe=()=>{
        if(!hasFiles) return !withFiles && !fileLabel() && !controls().length
        return fileLabel() && !!target() && controls().every(n=>state(n)===withFiles)
      }
      if(hasFiles){
        const box=target()
        check(box && state(box)!==null && titleOK() && dialog.isConnected,t("无法识别文件复选框，本条未提交", "File checkbox not recognized. Nothing submitted for this chat"))
        if(state(box)!==withFiles){
          check(controls().every(n=>n===box || n.matches('input[type=checkbox]') && (!visible(n)||getComputedStyle(n).opacity==='0')),t("文件选项不唯一，已停止", "Ambiguous file controls"))
          box.click()
          await sleep(450)
        }
      }
      check(safe(),t("文件选项与本批选择不一致，已停止", "File setting mismatch"))
      await guard(x)
      check(dialog.contains(confirm)&&dialog.isConnected&&titleOK()&&matches(confirm)&&safe())
      confirm.click()
    }
    await wait(()=>!dialogs().length&&!menus().length&&scan().length>=Math.min(1,items.length-1)&&!scan().some(y=>y.id===x.id),t("未能核实网页结果，请手动检查", "Could not verify the result. Check the sidebar"))
    await sleep(900)
    check(!scan().some(y=>y.id===x.id),t("条目重新出现，请检查网络", "Chat reappeared. Check your connection"))
  }
  $('#probe').onclick=async()=>{
    if(running) return
    const x=filtered().find(t=>!locked(t) && (!selected.size || selected.has(t.id)))
    if(!x){status.textContent=t("请先选一条未保护的聊天", "Select an unprotected chat first.");return}
    running=true
    stop=false
    const controls=[...root.querySelectorAll('button:not(:disabled),input:not(:disabled)')]
    controls.forEach(b=>b.disabled=true)
    status.textContent=t("检查菜单中，不会删除聊天", "Checking the menu without deleting anything\u2026")
    try {
      await act(x,true)
      status.textContent=t("已找到对应的删除菜单项，未执行删除。", "Delete action found. No changes made.")
    } catch(e){status.textContent=t("检查失败：", "Check failed. ")+e.message}
    finally {running=false; controls.forEach(b=>b.disabled=false)}
  }
  $('#go').onclick=async()=>{
    if (running || !batch.length || mode===t("删除", "Delete") && !verify.checked) return
    running=true
    stop=false
    $('#stop').hidden=false
    $('#go').hidden=$('#back').hidden=$('#ack').hidden=$('#close').hidden=true
    const withFiles=mode===t("删除", "Delete") && $('#withFiles').checked
    $('#fileRow').hidden=true
    let done=0, reason=''
    try {
      for (const x of batch) {
        status.textContent=mode+t("中 · ", " \u00b7 ")+(done+1)+' / '+batch.length+'\n'+x.title
        await act(x,false,withFiles)
        done++
        items=items.filter(y=>y.id!==x.id)
      }
    } catch(e) {reason='\n'+e.message+t("。请核实「", ". Check \u201c")+batch[done].title+t("」的状态，未继续处理后续条目。", "\u201d before retrying. Remaining chats were skipped.")}
    running=false
    $('#stop').hidden=true
    $('#close').hidden=false
    const message=t("侧栏已移除 ", "Removed from sidebar ")+done+' / '+batch.length+t(" 条。", ".")+(withFiles?t("其中 ", " File deletion selected for ")+done+t(" 条已勾选同时删除文件。", " chat(s)."):'')+reason
    items=scan()
    selected.clear()
    for (const x of batch.slice(done)) {
      if (items.some(y=>y.id===x.id && y.title===x.title && !locked(y))) selected.add(x.id)
    }
    review()
    status.textContent=message
  }
  items=scan()
  await reloadLocks()
  document.body.append(host)
})()
