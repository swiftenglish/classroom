// Public OAuth settings only. Never put a client secret or access token here.
// CLOUD_CONFIG is provided by the versioned public browser configuration script.
const DRIVE_SCOPE='https://www.googleapis.com/auth/drive.file';
let driveToken='',driveExpires=0,cloudBusy=false,cloudEpoch=0;
const cloudStatus=s=>$('cloudStatus').textContent=s;
function connected(){return !!driveToken&&Date.now()<driveExpires}
function cloudButtons(){let on=connected();$('cloudConnect').hidden=on;$('cloudDisconnect').hidden=!on;$('cloudConnect').disabled=cloudBusy||!CLOUD_CONFIG.clientId;$('cloudDisconnect').disabled=cloudBusy;for(let id of ['cloudSave','cloudRefresh'])$(id).disabled=cloudBusy||!on;for(let id of ['cloudPicker','cloudDocument'])$(id).disabled=cloudBusy||!on||!CLOUD_CONFIG.apiKey||!CLOUD_CONFIG.appId;for(let b of $('cloudList').querySelectorAll('button'))b.disabled=cloudBusy||!on}
function cloudReset(message='Disconnected. Local lessons remain available.'){cloudEpoch++;driveToken='';driveExpires=0;$('cloudList').replaceChildren();cloudStatus(message);cloudButtons()}
function cloudShow(){$('settings').open=false;$('cloudDialog').showModal();if(!CLOUD_CONFIG.clientId)cloudStatus('Google Drive is not configured. Local saving and lesson import/export are ready to use.');else if(!connected())cloudReset('Connect your Google account to access your Drive lesson copies.');cloudButtons()}
$('cloudOpen').onclick=cloudShow;$('localToCloud').onclick=()=>{$('library').close();cloudShow()};$('cloudClose').onclick=()=>$('cloudDialog').close();
const scriptLoads=new Map();function externalScript(url){if(!scriptLoads.has(url))scriptLoads.set(url,new Promise((resolve,reject)=>{let script=document.createElement('script');script.src=url;script.async=true;script.onload=resolve;script.onerror=()=>{scriptLoads.delete(url);script.remove();reject(new Error('Google service could not load. Check the internet connection.'))};document.head.append(script)}));return scriptLoads.get(url)}
async function cloudAction(fn){if(cloudBusy||fileBusy)return;cloudBusy=true;busy(true);cloudButtons();try{await fn()}catch(e){cloudStatus(e.message||'Google Drive operation failed.')}finally{cloudBusy=false;busy(false);cloudButtons()}}
$('cloudConnect').onclick=()=>cloudAction(async()=>{if(!CLOUD_CONFIG.clientId)throw Error('Google Drive is not configured.');if(!['http:','https:'].includes(location.protocol))throw Error('Open the hosted website to connect Google Drive.');await externalScript('https://accounts.google.com/gsi/client');const response=await new Promise((resolve,reject)=>{const client=google.accounts.oauth2.initTokenClient({client_id:CLOUD_CONFIG.clientId,scope:DRIVE_SCOPE,callback:r=>r.error?reject(Error(r.error_description||r.error)):resolve(r),error_callback:r=>reject(Error(r.type==='popup_closed'?'Sign-in was cancelled.':'Google sign-in popup could not open.'))});client.requestAccessToken({prompt:'select_account'})});if(!response.access_token||!response.scope?.split(' ').includes(DRIVE_SCOPE))throw Error('Drive file permission was not granted.');driveToken=response.access_token;driveExpires=Date.now()+Math.max(0,Number(response.expires_in||0)-30)*1000;cloudEpoch++;await listCloud()});
$('cloudDisconnect').onclick=()=>{if(cloudBusy)return;let token=driveToken;cloudReset();if(token&&window.google?.accounts?.oauth2)google.accounts.oauth2.revoke(token,()=>{})};
async function driveFetch(url,options={}){if(!connected()){cloudReset('Your Google session expired. Connect again.');throw Error('Your Google session expired. Connect again.')}const u=new URL(url);if(u.protocol!=='https:'||u.hostname!=='www.googleapis.com')throw Error('Unexpected Google API address.');let r=await fetch(u,{...options,headers:{...options.headers,Authorization:'Bearer '+driveToken},redirect:'error'});if(r.status===401){cloudReset('Google session expired. Connect again.');throw Error('Google session expired. Connect again.')}if(!r.ok){let detail='';try{detail=(await r.json()).error?.message||''}catch{}throw Error('Drive request failed ('+r.status+'). '+detail)}return r}
const DRIVE_API='https://www.googleapis.com/drive/v3/files';
async function listCloud(){cloudStatus('Loading lesson copies…');let files=[],next='',epoch=cloudEpoch;do{let query=new URLSearchParams({q:"trashed = false and appProperties has { key='swiftClassroom' and value='lesson' }",fields:'nextPageToken,files(id,name,modifiedTime,size,webViewLink)',orderBy:'modifiedTime desc',pageSize:'100'});if(next)query.set('pageToken',next);let result=await (await driveFetch(DRIVE_API+'?'+query)).json();files.push(...(result.files||[]));next=result.nextPageToken||'';if(files.length>=1000)break}while(next);if(epoch!==cloudEpoch)return;let list=$('cloudList');list.replaceChildren();for(let f of files){let r=el('div','cloud-row'),info=el('div');info.append(el('strong','',f.name||'Untitled lesson'),el('small','',f.modifiedTime?new Date(f.modifiedTime).toLocaleString():'Saved lesson'));let link=el('a','','Manage / share in Drive');link.href='https://drive.google.com/open?id='+encodeURIComponent(f.id);link.target='_blank';link.rel='noopener noreferrer';info.append(link);r.append(info,btn('Open',()=>cloudAction(()=>openCloudFile(f.id))));list.append(r)}cloudStatus(files.length?`${files.length} lesson ${files.length===1?'copy':'copies'} available.${next?' Showing the first 1,000.':''}`:'No Drive lesson copies yet. Save your current lesson to get started.');cloudButtons()}
async function uploadCloud(blob,deck){const metadata={name:lessonFilename(deck.title),mimeType:'application/json',appProperties:{swiftClassroom:'lesson'}};const endpoint='https://www.googleapis.com/upload/drive/v3/files';let response;if(blob.size<=5*1024*1024){const boundary='swift_'+Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify(metadata),'\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n',blob,'\r\n--'+boundary+'--\r\n']);response=await driveFetch(endpoint+'?uploadType=multipart&fields=id,name',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})}else{const init=await driveFetch(endpoint+'?uploadType=resumable&fields=id,name',{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':'application/json','X-Upload-Content-Length':String(blob.size)},body:JSON.stringify(metadata)});let session=init.headers.get('Location');if(!session)throw Error('Google did not return an upload session.');response=await driveFetch(session,{method:'PUT',headers:{'Content-Type':'application/json'},body:blob})}return response.json()}
$('cloudSave').onclick=()=>cloudAction(async()=>{cloudStatus('Preparing complete lesson…');const {blob,deck}=await packPortable();cloudStatus('Uploading lesson copy…');const result=await uploadCloud(blob,deck);if(!result.id)throw Error('Google did not confirm the save.');note('Saved: '+deck.title+' to Drive');try{await listCloud();cloudStatus('Saved a new Drive copy: '+deck.title+'. Share it from Drive if needed.')}catch{cloudStatus('Drive confirmed the save. The list could not refresh; use Refresh.')}});
$('cloudRefresh').onclick=()=>cloudAction(listCloud);
async function openCloudFile(id){if(!/^[A-Za-z0-9_-]+$/.test(id))throw Error('Invalid Drive file ID.');cloudStatus('Checking lesson…');const path=DRIVE_API+'/'+encodeURIComponent(id);const meta=await (await driveFetch(path+'?supportsAllDrives=true&fields=name,size,mimeType,trashed')).json();if(meta.trashed||!String(meta.name||'').toLowerCase().endsWith('.swiftlesson'))throw Error('Choose a .swiftlesson file.');if(Number(meta.size)>IMPORT_LIMIT)throw Error('Lesson exceeds the portable file size limit.');cloudStatus('Downloading lesson…');const response=await driveFetch(path+'?alt=media&supportsAllDrives=true');const blob=await response.blob();const loaded=await importPortable(blob);if(loaded){$('cloudDialog').close();cloudStatus('Lesson opened. Save a new copy to keep changes in Drive.')}else cloudStatus('Open cancelled. Current lesson unchanged.')}
async function chooseDriveFile(lessonOnly){
 if(!connected())throw Error('Connect Google Drive first.');
 await externalScript('https://apis.google.com/js/api.js');
 await new Promise((resolve,reject)=>gapi.load('picker',{callback:resolve,onerror:()=>reject(Error('Google Picker failed to load.')),timeout:15000,ontimeout:()=>reject(Error('Google Picker timed out.'))}));
 let selection;try{selection=await new Promise((resolve,reject)=>{
  const P=google.picker;
  const makeView=()=>{let view=new P.DocsView(P.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(false);if(lessonOnly)view.setMimeTypes('application/json,application/octet-stream');return view};
  const picker=new P.PickerBuilder().addView(makeView()).addView(makeView().setOwnedByMe(false)).addView(makeView().setEnableDrives(true)).setAppId(CLOUD_CONFIG.appId).setDeveloperKey(CLOUD_CONFIG.apiKey).setOAuthToken(driveToken).setOrigin(location.origin).setTitle(lessonOnly?'Choose a shared Swift Classroom lesson':'Choose a teaching file').setCallback(data=>{
   if(data.action===P.Action.PICKED)resolve(data.docs?.[0]||null);else if(data.action===P.Action.CANCEL)resolve(null);else if(data.action==='error')reject(Error('Google Picker could not open.'));
  }).build();
  $('cloudDialog').close();picker.setVisible(true);
 })}finally{if(!$('cloudDialog').open)$('cloudDialog').showModal()}
 return selection;
}
async function importDriveDocument(selected){
 const id=selected.id;if(!/^[A-Za-z0-9_-]+$/.test(id))throw Error('Invalid Drive file ID.');
 const generation=pageGeneration,path=DRIVE_API+'/'+encodeURIComponent(id);
 const resourceKey=selected.resourceKey;const options=typeof resourceKey==='string'&&/^[A-Za-z0-9_-]+$/.test(resourceKey)?{headers:{'X-Goog-Drive-Resource-Keys':id+'/'+resourceKey}}:{};
 cloudStatus('Checking teaching file…');
 const meta=await (await driveFetch(path+'?supportsAllDrives=true&fields=id,name,mimeType,size,trashed,capabilities(canDownload)',options)).json();
 if(meta.trashed)throw Error('This file is in the trash.');
 const name=String(meta.name||'Teaching file').slice(0,500),mime=meta.mimeType||'';
 if(name.toLowerCase().endsWith('.swiftlesson')){await openCloudFile(id);return}
 const nativePDF=['application/vnd.google-apps.document','application/vnd.google-apps.presentation'].includes(mime);
 const isImage=/^image\/(png|jpeg|webp)$/.test(mime);
 const kind=nativePDF?'pdf':Object.keys(mediaTypes).find(t=>validMedia(t,mime));
 if(!isImage&&!kind){
  if(generation!==pageGeneration)throw Error('The lesson page changed. Select the file again.');
  const url='https://drive.google.com/open?id='+encodeURIComponent(id)+(resourceKey&&options.headers?'&resourcekey='+encodeURIComponent(resourceKey):'');
  add('resources',{data:{links:name.replace(/[|\r\n]/g,' ')+' | '+url}});
  $('cloudDialog').close();note('Added Drive link: '+name);return;
 }
 if(meta.capabilities?.canDownload===false)throw Error('Drive permissions do not allow downloading or exporting this file.');
 const limit=isImage?15*1024*1024:MEDIA_LIMIT;if(Number(meta.size)>limit)throw Error('File exceeds the '+(isImage?'15':'60')+' MB import limit.');
 if(!confirm('Import a local copy of “'+name+'” into this lesson? Copies may be included in saved or shared lessons.')){cloudStatus('Import cancelled.');return}
 cloudStatus('Importing '+name+'…');
 const url=nativePDF?path+'/export?mimeType=application%2Fpdf':path+'?alt=media&supportsAllDrives=true';
 const response=await driveFetch(url,options),blob=await response.blob();
 if(!blob.size||blob.size>limit)throw Error('File is empty or exceeds the import limit.');
 if(isImage){
  const bitmap=await createImageBitmap(blob);const canvas=el('canvas'),scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  const src=canvas.toDataURL('image/webp',.84);if(!safeImage(src))throw Error('Image exceeds the lesson storage limit.');
  if(generation!==pageGeneration)throw Error('The lesson page changed. Select the file again.');
  const width=Math.min(550,surface.clientWidth*.65),height=Math.max(100,Math.min(surface.clientHeight*.65,width*canvas.height/canvas.width));add('image',{width,height,data:{src,alt:name}});
 }else{
  const type=nativePDF?'application/pdf':mime,asset=new Blob([blob],{type});
  if(kind==='pdf'&&!(await asset.slice(0,5).text()).startsWith('%PDF-'))throw Error('Invalid PDF file.');
  if(generation!==pageGeneration)throw Error('The lesson page changed. Select the file again.');
  const assetId=await storeAsset(asset);
  if(generation!==pageGeneration)throw Error('The lesson page changed. Select the file again.');
  add(kind,{data:{assetId,filename:nativePDF?name+'.pdf':name,mime:type,position:0,rate:1,volume:1}});
 }
 $('cloudDialog').close();note('Added from Google Drive: '+name);
}
$('cloudPicker').onclick=()=>cloudAction(async()=>{const selected=await chooseDriveFile(true);if(selected)await openCloudFile(selected.id);else cloudStatus('File selection cancelled.')});
$('cloudDocument').onclick=()=>cloudAction(async()=>{const selected=await chooseDriveFile(false);if(selected)await importDriveDocument(selected);else cloudStatus('File selection cancelled.')});
const driveTool=btn('Google Drive',cloudShow,'tool');driveTool.replaceChildren(el('b','','△'),el('span','label','Google Drive'));driveTool.title='Open Google Drive teaching files';$('tools').append(driveTool);
cloudButtons();

