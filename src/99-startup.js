// Observe display changes instead of cloning every unchanged widget at each TV tick.
new MutationObserver(records=>{for(const record of records){const node=record.target.nodeType===1?record.target:record.target.parentElement;const widget=node?.closest('.widget');if(widget)tvDirtyNodes.add(widget)}}).observe(surface,{subtree:true,attributes:true,childList:true,characterData:true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){flushTyping();persist()}});
function updateOfflineStatus(text){const node=$('offlineStatus');if(node)node.textContent=text}
function checkOffline(){if(!('serviceWorker'in navigator)||!window.isSecureContext){updateOfflineStatus('Offline startup unavailable in this browser or connection.');return}
 navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(reg=>{reg.active?.postMessage({type:'SWIFT_OFFLINE_STATUS'})}).catch(()=>updateOfflineStatus('Offline setup unavailable. Use the online version.'));
}
if('serviceWorker'in navigator){navigator.serviceWorker.addEventListener('controllerchange',()=>navigator.serviceWorker.controller?.postMessage({type:'SWIFT_OFFLINE_STATUS'}));navigator.serviceWorker.addEventListener('message',event=>{if(event.data?.type==='SWIFT_OFFLINE_STATUS'&&event.data.release==='v10-5-polish1')updateOfflineStatus(event.data.shell?(event.data.font?'Offline app and Montserrat cache ready. Drive requires internet.':'Offline app cached. Font cache not yet complete; fallback typography may appear.'):'Offline app not yet cached. Reopen online.')});}
window.addEventListener('online',checkOffline);
window.addEventListener('offline',()=>updateOfflineStatus('Offline — Drive and external links require internet.'));
window.addEventListener('pagehide',persist);try{let stored=localStorage.getItem(key)||localStorage.getItem(previousKey)||localStorage.getItem('swift-classroom-v5')||localStorage.getItem('swift-classroom-v4')||localStorage.getItem(olderKey)||localStorage.getItem(legacyKey);if(stored)loadDeck(JSON.parse(stored));else loadDeck({title:'Untitled lesson',theme:'swift',widgets:[]})}catch(e){loadDeck({title:'Untitled lesson',theme:'swift',widgets:[]});note('Previous workspace could not be restored')}
checkOffline();
