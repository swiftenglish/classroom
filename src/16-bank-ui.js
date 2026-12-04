// Activity bank management and six reusable classroom activity renderers.
const bankToolDefs={matching:['Matching','↔',750,530],sorting:['Category sorting','▤',780,520],gapfill:['Gap fill','___',670,430],flashcards:['Flashcards','▣',620,400],wheel:['Random wheel','◉',600,580],memory:['Memory game','▦',750,540]};
Object.assign(defs,bankToolDefs);specialTypes.push(...bankActivityTypes);
const bankHelp={matching:'Match the terms to their partners.',sorting:'Select or drag a term into its category, then check.',gapfill:'Complete the sentence. Check or reveal the accepted answers.',flashcards:'Recall the other side of the card before revealing it.',wheel:'Spin to choose a prompt from this round.',memory:'Turn over two cards to find a term–meaning pair.'};
const bankDescriptions={matching:'Match terms and meanings',sorting:'Sort vocabulary into categories',gapfill:'Open cloze and alternative answers',flashcards:'Two-sided retrieval practice',wheel:'Random prompt selection',memory:'Find matching pairs'};
function bankActivityDefaults(type){
 const bank=originalBankSamples[type==='sorting'?1:type==='memory'?2:0];
 return {bankJSON:JSON.stringify(bank),stateJSON:''};
}
function loadActivityBanks(){
 try{
  const raw=JSON.parse(localStorage.getItem(bankStorageKey)||'[]');
  if(!Array.isArray(raw))return [];
  const used=new Set(),out=[];
  for(const entry of raw.slice(0,30)){try{if(typeof entry.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(entry.id)||used.has(entry.id))continue;out.push({id:entry.id,bank:normalizeBank(entry.bank)});used.add(entry.id)}catch{}}
  return out;
 }catch{return []}
}
function storeActivityBanks(banks){
 try{const data=JSON.stringify(banks);bankAssert(banks.length<=30&&data.length<=1500000,'Activity library limit reached. Delete an unused bank or use a smaller one.');localStorage.setItem(bankStorageKey,data);return true}catch(error){bankDialogStatus(error.message||'Unable to save activity bank.');return false}
}
const bankDialog=$('activityBankDialog'),bankSource=$('bankSource'),bankRows=$('bankRows'),bankFormat=$('bankFormat');
let bankTarget=null,bankSelected='',bankDraftDirty=false;
function bankDialogStatus(message){$('bankStatus').textContent=message}
function bankOption(value,label){const option=el('option','',label);option.value=value;return option}
function refreshBankSources(selected=''){
 bankSource.replaceChildren(bankOption('','New / unsaved bank'));
 const saved=el('optgroup');saved.label='Saved on this browser';
 for(const item of loadActivityBanks())saved.append(bankOption(item.id,item.bank.title+' · '+item.bank.level));
 if(saved.children.length)bankSource.append(saved);
 const samples=el('optgroup');samples.label='Original Swift English samples';
 originalBankSamples.forEach((b,i)=>samples.append(bankOption('sample-'+i,b.title+' · '+b.level)));bankSource.append(samples);bankSource.value=selected;bankSelected=bankSource.value;
}
function fillBankEditor(bank){
 $('bankName').value=bank.title;$('bankLevel').value=bank.level;$('bankTopic').value=bank.topic;$('bankBook').value=bank.book;$('bankUnit').value=bank.unit;bankRows.value=bankTable(bank);bankDraftDirty=false;
}
function clearBankEditor(){
 $('bankName').value='';$('bankLevel').value='Mixed';$('bankTopic').value='';$('bankBook').value='';$('bankUnit').value='';bankRows.value='term,meaning,category,gap,answers\n';bankDraftDirty=false;
}
function readBankEditor(){return normalizeBank({version:1,title:$('bankName').value,level:$('bankLevel').value,topic:$('bankTopic').value,book:$('bankBook').value,unit:$('bankUnit').value,rows:parseBankTable(bankRows.value)})}
function refreshBankFormat(){
 let bank;try{bank=readBankEditor()}catch{}
 const type=bankFormat.value;bankFormat.replaceChildren();
 for(const t of bankActivityTypes){const message=bank?bankFormatError(bank,t):'';let option=bankOption(t,defs[t][0]+(message?' · needs more data':''));option.disabled=!!message&&t!==bankTarget?.type;bankFormat.append(option)}
 const preferred=bankTarget?.type||type;bankFormat.value=preferred;
 if(!bankFormat.value||bankFormat.selectedOptions[0]?.disabled)bankFormat.value=bankTarget?.type||[...bankFormat.options].find(x=>!x.disabled)?.value||'';
 bankFormat.disabled=!!bankTarget;$('bankAdd').textContent=bankTarget?'Apply to this activity':'Add activity to page';
 $('bankDelete').disabled=!loadActivityBanks().some(x=>x.id===bankSelected);
}
function openActivityBank(target=null){
 bankTarget=target;bankDialogStatus('');refreshBankSources(target?'':'sample-0');
 if(target){try{fillBankEditor(decodeBank(target.data.bankJSON))}catch{fillBankEditor(originalBankSamples[0])}}else fillBankEditor(originalBankSamples[0]);
 bankFormat.value=target?.type||'matching';refreshBankFormat();bankDialog.showModal();
}
function chooseBankSource(){
 const requested=bankSource.value;
 if(bankDraftDirty&&!confirm('Discard unsaved edits to this bank?')){bankSource.value=bankSelected;return}
 bankSelected=requested;
 if(requested.startsWith('sample-'))fillBankEditor(originalBankSamples[Number(requested.slice(7))]);
 else{const entry=loadActivityBanks().find(x=>x.id===requested);if(entry)fillBankEditor(entry.bank);else clearBankEditor()}
 refreshBankFormat();bankDialogStatus('');
}
function saveActivityBank(copy=false){
 try{
  const bank=readBankEditor(),list=loadActivityBanks(),existing=list.find(x=>x.id===bankSelected);
  let id=existing&&!copy?existing.id:(crypto.randomUUID?.()||'bank-'+Date.now()+'-'+Math.random().toString(36).slice(2));
  if(existing&&!copy){if(!confirm('Replace the saved bank “'+existing.bank.title+'”? Activities already on lesson pages will keep their own copies.'))return;list[list.indexOf(existing)]={id,bank}}else list.push({id,bank});
  if(!storeActivityBanks(list))return;refreshBankSources(id);fillBankEditor(bank);refreshBankFormat();bankDialogStatus('Saved on this browser. Existing activities are unchanged.');
 }catch(error){bankDialogStatus(error.message)}
}
function closeBankDialog(){if(!bankDraftDirty||confirm('Close without saving the bank edits to your library?'))bankDialog.close()}
bankSource.addEventListener('change',chooseBankSource);
for(const id of ['bankName','bankLevel','bankTopic','bankBook','bankUnit','bankRows'])$(id).addEventListener('input',()=>{bankDraftDirty=true;refreshBankFormat()});
$('bankClose').onclick=closeBankDialog;
bankDialog.addEventListener('cancel',e=>{e.preventDefault();closeBankDialog()});
bankDialog.addEventListener('close',()=>{bankTarget=null;bankDraftDirty=false});
$('bankNew').onclick=()=>{if(bankDraftDirty&&!confirm('Discard unsaved bank edits?'))return;refreshBankSources('');clearBankEditor();refreshBankFormat();bankDialogStatus('Enter a title and paste your own entries.')};
$('bankSave').onclick=()=>saveActivityBank(false);
$('bankCopy').onclick=()=>saveActivityBank(true);
$('bankDelete').onclick=()=>{const list=loadActivityBanks(),entry=list.find(x=>x.id===bankSelected);if(!entry||!confirm('Delete the saved bank “'+entry.bank.title+'”? Existing lesson activities are unaffected.'))return;if(storeActivityBanks(list.filter(x=>x.id!==entry.id))){refreshBankSources('');clearBankEditor();refreshBankFormat();bankDialogStatus('Saved bank deleted.')}};
$('bankFileOpen').onclick=()=>{$('bankFile').value='';$('bankFile').click()};
$('bankFile').onchange=async()=>{const file=$('bankFile').files[0];if(!file)return;if(bankDraftDirty&&!confirm('Replace the current table with the imported file?'))return;try{bankAssert(file.size<=200000,'CSV/TSV file exceeds 200 KB.');const text=await file.text();const rows=parseBankTable(text);const bank=normalizeBank({version:1,title:file.name.replace(/\.[^.]+$/,'').slice(0,100)||'Imported bank',level:$('bankLevel').value,topic:$('bankTopic').value,book:$('bankBook').value,unit:$('bankUnit').value,rows});refreshBankSources('');fillBankEditor(bank);bankDraftDirty=true;refreshBankFormat();bankDialogStatus('Imported '+bank.rows.length+' entries. Save the bank or add an activity.')}catch(error){bankDialogStatus(error.message)}};
$('bankAdd').onclick=()=>{
 try{
  const bank=readBankEditor(),type=bankTarget?.type||bankFormat.value,error=bankFormatError(bank,type);bankAssert(!error,error);
  const target=bankTarget,bankJSON=JSON.stringify(bank),stateJSON=JSON.stringify(newBankRound(bank,type));
  if(target){bankAssert(widgets.includes(target),'This activity is no longer on the current page.');target.data.bankJSON=bankJSON;target.data.stateJSON=stateJSON;target.body.replaceChildren();renderBankActivity(target);changed()}
  else{bankAssert(widgets.length<100,'This page already contains 100 widgets.');add(type,{data:{bankJSON,stateJSON}})}
  bankDraftDirty=false;bankDialog.close();note('Added '+defs[type][0]+' from '+bank.title+'. Each activity has its own portable copy.');
 }catch(error){bankDialogStatus(error.message)}
};
function validateBankWidget(type,data){
 const bank=decodeBank(data.bankJSON),error=bankFormatError(bank,type);bankAssert(!error,error);
 bankAssert(data.stateJSON===undefined||typeof data.stateJSON==='string'&&data.stateJSON.length<=20000,'Invalid activity progress.');
 data.bankJSON=JSON.stringify(bank);
 data.stateJSON=JSON.stringify(readBankRound(bank,type,data.stateJSON));
}
function renderBankActivity(w){
 const b=w.body,d=w.data,t=w.type;b.classList.add('activity-body','bank-activity');
 let bank,state;try{bank=decodeBank(d.bankJSON);state=readBankRound(bank,t,d.stateJSON)}catch{b.append(el('div','activity-clue','This activity needs a valid bank.'),btn('Choose activity bank',()=>openActivityBank(w),'editonly'));return}
 d.bankJSON=JSON.stringify(bank);d.stateJSON=JSON.stringify(state);
 let transient='';
 activityHeader(b,bank.title,[bank.level,bank.topic,bank.book,bank.unit].filter(Boolean).join(' · '));
 const instructions=el('div','bank-instructions',bankHelp[t]),display=el('div','bank-display'),feedback=el('div','bank-feedback'),controls=row(),editor=row();
 feedback.setAttribute('role','status');editor.classList.add('editonly');editor.append(btn('Change activity bank',()=>openActivityBank(w)));
 b.append(instructions,display,feedback,controls,editor);
 function save(){d.stateJSON=JSON.stringify(state);changed()}
 function run(fn){const key=document.activeElement?.dataset?.bankKey;fn();draw();save();if(key){const next=[...display.querySelectorAll('button[data-bank-key]')].find(x=>x.dataset.bankKey===key&&!x.disabled);next?.focus({preventScroll:true})}}
 function control(label,fn,primary=false){controls.append(btn(label,()=>run(fn),primary?'primary':''))}
 function choice(text,key,fn,kind='',disabled=false){const button=btn(text,()=>run(fn),'bank-choice'+(kind?' '+kind:''));button.dataset.bankKey=String(key);button.disabled=disabled;return button}
 function status(message,kind=''){feedback.textContent=message;feedback.dataset.kind=kind}
 function card(id){return bank.rows[id]}
 function current(){return card(state.ids[state.cursor])}
 function progress(){return (state.cursor+1)+' / '+state.ids.length}
 function next(delta){state.cursor=(state.cursor+delta+state.ids.length)%state.ids.length;state.revealed=false;state.response='';state.checked=false;transient=''}
 function restart(){state=newBankRound(bank,t);transient=''}
 function resetRound(){const prev=state;state=newBankRound(bank,t);state.ids=[...prev.ids];if(t==='matching')state.right=bankShuffle(state.ids);if(t==='memory')state.cards=bankShuffle(state.ids.flatMap(i=>[i*2,i*2+1]));transient=''}
 if(t==='flashcards'||t==='gapfill'){control('‹ Previous',()=>next(-1));control('Next ›',()=>next(1),true)}
 if(t==='flashcards'){control('Flip direction',()=>{state.reverse=!state.reverse;state.revealed=false});control('Reveal / hide',()=>{state.revealed=!state.revealed})}
 if(t==='gapfill')control('Reveal / hide answer',()=>{state.revealed=!state.revealed});
 if(t==='matching'||t==='sorting'||t==='memory')control('Reveal / hide solution',()=>{state.revealed=!state.revealed});
 if(t==='wheel'){control('Spin',()=>{const available=state.ids.filter(i=>!state.removed.includes(i));if(!available.length){transient='All prompts used — reset the round.';return}state.winner=available[Math.floor(Math.random()*available.length)];transient=''},true);control('Remove selected',()=>{if(state.winner>=0&&!state.removed.includes(state.winner))state.removed.push(state.winner);state.winner=-1;transient=''})}
 control('Reset round',resetRound);control('New round',restart);
 function drawMatching(){
  const grid=el('div','bank-match'),left=el('div','bank-column'),right=el('div','bank-column');
  const choose=(id)=>{state.chosen=id;transient=''};
  const match=(id)=>{if(state.chosen<0){transient='Choose a term first.';return}if(state.chosen===id){if(!state.done.includes(id))state.done.push(id);state.chosen=-1;transient='Correct match!'}else transient='Not quite — try a different partner.'};
  for(const id of state.ids){const done=state.done.includes(id),mark=done||state.revealed?'paired':state.chosen===id?'selected':'';const label=(done||state.revealed?'['+(state.ids.indexOf(id)+1)+'] ':'')+card(id).term;left.append(choice(label,'left-'+id,()=>choose(id),mark,done||state.revealed))}
  for(const id of state.right){const done=state.done.includes(id),label=(done||state.revealed?'['+(state.ids.indexOf(id)+1)+'] ':'')+card(id).meaning;right.append(choice(label,'right-'+id,()=>match(id),done||state.revealed?'paired':'',done||state.revealed))}
  grid.append(left,right);display.append(grid);status(state.revealed?'Solution shown':state.done.length===state.ids.length?'All pairs matched!':transient||state.done.length+' / '+state.ids.length+' pairs matched',state.done.length===state.ids.length?'correct':'');
 }
 function drawSorting(){
  const categories=new Map();for(const id of state.ids){const label=card(id).category,key=bankNorm(label);if(!categories.has(key))categories.set(key,label)}
  const pool=el('div','bank-sort-pool'),groups=el('div','bank-sort-groups');
  function select(id){state.chosen=state.chosen===id?-1:id;state.checked=false;transient=''}
  function place(id,category){if(!state.ids.includes(id))return;if(category===null)delete state.placements[id];else state.placements[id]=category;state.chosen=-1;state.checked=false;transient=''}
  function dragTarget(node,category){node.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('application/x-swift-bank-choice')){e.preventDefault();e.dataTransfer.dropEffect='move'}});node.addEventListener('drop',e=>{if(![...e.dataTransfer.types].includes('application/x-swift-bank-choice'))return;e.preventDefault();e.stopPropagation();try{const item=JSON.parse(e.dataTransfer.getData('application/x-swift-bank-choice'));if(item.widget===w.id&&state.ids.includes(item.id))run(()=>place(item.id,category))}catch{}})}
  function tile(id){const correct=state.placements[id]===bankNorm(card(id).category);let kind=state.chosen===id?'selected':state.checked||state.revealed?(correct?'paired':'incorrect'):'';const button=choice(card(id).term,'sort-'+id,()=>select(id),kind,state.revealed);button.draggable=!state.revealed;button.addEventListener('dragstart',e=>{e.dataTransfer.setData('application/x-swift-bank-choice',JSON.stringify({widget:w.id,id}));e.dataTransfer.effectAllowed='move'});return button}
  for(const id of state.ids)if(state.revealed?false:!Object.hasOwn(state.placements,id))pool.append(tile(id));
  if(!state.revealed){const back=choice('Return selected to word bank','return',()=>{if(state.chosen>=0)place(state.chosen,null)},'bank-return',state.chosen<0);pool.append(back);dragTarget(pool,null)}
  for(const [key,label] of categories){const group=el('div','bank-sort-group');const header=choice(label,'category-'+label,()=>{if(state.chosen<0){transient='Select a term first.';return}place(state.chosen,key)},'bank-category',state.revealed);group.append(header);for(const id of state.ids)if((state.revealed?bankNorm(card(id).category):state.placements[id])===key){if(state.revealed)group.append(el('div','bank-solution-tile',card(id).term));else group.append(tile(id))}if(!state.revealed)dragTarget(group,key);groups.append(group)}
  if(!state.revealed)display.append(pool);display.append(groups);
  const assigned=Object.keys(state.placements).length,correct=state.ids.filter(i=>state.placements[i]===bankNorm(card(i).category)).length;
  if(!state.revealed){const check=btn('Check categories',()=>run(()=>{state.checked=true;transient=''}),'primary editonly');check.disabled=assigned!==state.ids.length;display.append(check)}
  status(state.revealed?'Solution shown':state.checked?correct+' / '+state.ids.length+' correctly sorted':transient||assigned+' / '+state.ids.length+' placed',state.checked&&correct===state.ids.length?'correct':'');
 }
 function drawGap(){
  const r=current();display.append(el('div','bank-question',r.gap),el('div','bank-progress',progress()));
  if(state.checked)display.append(el('div','bank-response','Your answer: '+(state.response||'—')));
  const form=el('form','bank-gap-form editonly');const input=field(state.response);input.maxLength=300;input.setAttribute('aria-label','Gap answer');input.placeholder='Type an answer';const submit=el('button','primary','Check answer');submit.type='submit';form.append(input,submit);form.onsubmit=e=>{e.preventDefault();run(()=>{state.response=input.value.slice(0,300);state.checked=true})};display.append(form);
  if(state.revealed)display.append(el('div','bank-answer','Accepted: '+bankAnswers(r).join(' / ')));
  const correct=state.checked&&bankAnswerCorrect(r,state.response);status(state.checked?(correct?'Correct!':'Not quite — try again or discuss an alternative.'):'Discuss the missing words before checking.',correct?'correct':state.checked?'incorrect':'');
 }
 function drawFlash(){
  const r=current(),front=state.reverse?r.meaning:r.term,back=state.reverse?r.term:r.meaning;
  display.append(el('div','bank-progress',progress()+' · '+(state.reverse?'Meaning → term':'Term → meaning')),el('div','bank-flash-front',front));
  if(state.revealed)display.append(el('div','bank-answer',back));else display.append(el('div','bank-flash-hint','Think of the other side.'));
  status(state.revealed?'Answer revealed':'Recall before revealing.');
 }
 function drawMemory(){
  const grid=el('div','bank-memory');for(const code of state.cards){const id=Math.floor(code/2),solved=state.done.includes(id),open=state.opened.includes(code),visible=solved||open||state.revealed;let label=visible?(code%2?card(id).meaning:card(id).term):'?';if(state.revealed||solved)label='['+(state.ids.indexOf(id)+1)+'] '+label;const button=choice(label,'memory-'+code,()=>{
   if(state.opened.length===2)state.opened=[];if(state.opened.includes(code))return;state.opened.push(code);if(state.opened.length===2){if(Math.floor(state.opened[0]/2)===id){if(!state.done.includes(id))state.done.push(id);state.opened=[];transient='Pair found!'}else transient='Different pair — choose another card.'}else transient='Find its partner.';
  },solved||state.revealed?'paired':open?'selected':'covered',solved||open||state.revealed);if(!visible)button.setAttribute('aria-label','Face-down card '+(state.cards.indexOf(code)+1));grid.append(button)}
  display.append(grid);status(state.revealed?'Solution shown':state.done.length===state.ids.length?'All pairs found!':transient||state.done.length+' / '+state.ids.length+' pairs found',state.done.length===state.ids.length?'correct':'');
 }
 function drawWheel(){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 360 360');svg.setAttribute('role','img');svg.setAttribute('aria-label','Random selection wheel');svg.classList.add('bank-wheel');const colors=['#203d58','#426c89','#447c70','#8d6949','#985063','#67597e'];
  function node(tag,attrs,text){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;svg.append(n);return n}
  const ids=state.ids.filter(i=>!state.removed.includes(i)),n=ids.length;
  for(let i=0;i<n;i++){const id=ids[i],a=2*Math.PI*i/n-Math.PI/2,b=2*Math.PI*(i+1)/n-Math.PI/2,m=(a+b)/2,color=colors[i%colors.length],winner=id===state.winner;const x=180+155*Math.cos(a),y=180+155*Math.sin(a),xx=180+155*Math.cos(b),yy=180+155*Math.sin(b);
   if(n===1)node('circle',{cx:180,cy:180,r:155,fill:color,stroke:winner?'#e4b75e':'white','stroke-width':winner?5:1});else node('path',{d:'M180 180 L'+x+' '+y+' A155 155 0 '+(n===2?0:0)+' 1 '+xx+' '+yy+' Z',fill:color,stroke:winner?'#e4b75e':'white','stroke-width':winner?5:1});
   const term=card(id).term,short=term.length>18?term.slice(0,17)+'…':term;node('text',{x:180+100*Math.cos(m),y:184+100*Math.sin(m),fill:'white','font-size':n>8?10:12,'font-weight':600,'text-anchor':'middle'},short);
   if(winner){const px=180+171*Math.cos(m),py=180+171*Math.sin(m),lx=180+157*Math.cos(m-.055),ly=180+157*Math.sin(m-.055),rx=180+157*Math.cos(m+.055),ry=180+157*Math.sin(m+.055);node('path',{d:'M'+px+' '+py+' L'+lx+' '+ly+' L'+rx+' '+ry+' Z',fill:'#cd273e'})}
  }
  node('circle',{cx:180,cy:180,r:19,fill:'#fff',stroke:'#c3cfda','stroke-width':2});
  display.append(svg,el('div','bank-wheel-result',state.winner>=0?card(state.winner).term:n?'Ready to spin':'Round complete'));
  status(transient||ids.length+' / '+state.ids.length+' prompts available');
 }
 function draw(){display.replaceChildren();feedback.dataset.kind='';if(t==='matching')drawMatching();else if(t==='sorting')drawSorting();else if(t==='gapfill')drawGap();else if(t==='flashcards')drawFlash();else if(t==='memory')drawMemory();else drawWheel()}
 draw();
}
