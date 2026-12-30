chrome.action.onClicked.addListener(async tab=>{
  if (!tab.url?.startsWith('https://chatgpt.com/')) {
    await chrome.tabs.create({url:'https://chatgpt.com/'})
    return
  }
  await chrome.scripting.executeScript({target:{tabId:tab.id},files:['panel.js']})
})
