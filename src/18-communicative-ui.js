// Communicative tasks: shared board, separate teacher/learner cards, timer and portable progress.
const commEditor=$('commEditor'),commPrivate=$('commPrivate');
let commEditing=null;
function commField(label,value,kind='textarea',limit=4000){
 const wrap=el('label','comm-field',label);let input;
 if(kind==='select'){input=el('select');for(const level of bankLevels){const o=el('option','',level);o.value=level;input.append(o)}input.value=value}
 else if(kind==='textarea'){input=area(value);input.rows=4;input.maxLength=limit}
 else{input=field(value,kind);if(kind==='number'){input.min=15;input.max=1800;input.step=1}else input.maxLength=limit}
 input.setAttribute('aria-label',label);wrap.append(input);return {wrap,input}
}
function commLines(value){return value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)}
function commClosePrivate(){if(commPrivate.open)commPrivate.close();$('commPrivateContent').replaceChildren();$('commPrivateActions').replaceChildren()}
$('commPrivateClose').onclick=commClosePrivate;
commPrivate.addEventListener('close',()=>{$('commPrivateContent').replaceChildren();$('commPrivateActions').replaceChildren()});
function commOpenPrivate(title,content,actions=[]){
 if(document.body.classList.contains('present')){note('Exit single-screen presentation before opening private cards. Use the separate TV window.');return false}
 $('commPrivateTitle').textContent=title;$('commPrivateContent').replaceChildren(content);$('commPrivateActions').replaceChildren(...actions);
 if(!commPrivate.open)commPrivate.showModal();return true
}
function commPrintCard(title,task,body){
 if(document.body.classList.contains('present'))return;
 // A dedicated local document contains only the chosen learner card, never the other card or teacher key.
 const popup=window.open('','_blank','popup,width=700,height=720');if(!popup){note('Unable to open print card. Allow pop-ups.');return}
 const doc=popup.document;doc.title=title;doc.documentElement.lang='en';doc.head.replaceChildren();const css=doc.createElement('style');css.textContent='body{font-family:Arial,sans-serif;color:#162b40;margin:32px;line-height:1.55}h1{font-size:23px}h2{font-size:15px}p{white-space:pre-wrap;overflow-wrap:anywhere}button{padding:9px 16px;font:inherit}@media print{button{display:none}body{margin:12mm}}';doc.head.append(css);doc.body.replaceChildren();
 function add(tag,text){const n=doc.createElement(tag);n.textContent=text;doc.body.append(n);return n}
 add('h2','Swift English School · Speaking task');add('h1',title);add('p',task);add('p',body);add('button','Print card').onclick=()=>popup.print();
}
function commEdit(w){
 if(document.body.classList.contains('present'))return;
 if(!widgets.includes(w))return;
 w.stop?.();commEditing=w;
 let c;try{c=commDecode(w.type,w.data.commJSON)}catch{c=commDecode(w.type,commDefault(w.type).commJSON)}
 const type=w.type,fields={},container=$('commEditorFields');container.replaceChildren();$('commEditorTitle').textContent='Edit '+defs[type][0];$('commEditorStatus').textContent='';
 function add(key,label,value,kind,limit){const f=commField(label,value,kind,limit);fields[key]=f.input;container.append(f.wrap);return f.input}
 add('title','Activity title',c.title,'text',100);add('level','CEFR level',c.level,'select');add('task','Shared task (shown to students)',c.task,'textarea',1200);
 add('language','Useful language (one phrase per line)',c.language.join('\n'),'textarea',3000);add('seconds','Timer duration (seconds)',c.seconds,'number');
 if(type==='taboo'){
  const cards=add('cards','Private cards: target | forbidden;words (one per line)',c.cards.map(x=>x.term+' | '+x.forbidden).join('\n'),'textarea',60000);cards.rows=7;
  const bankSelect=el('select');bankSelect.setAttribute('aria-label','Use saved vocabulary bank');const blank=el('option','','Choose a bank');blank.value='';bankSelect.append(blank);
  const banks=[...originalBankSamples.map((bank,i)=>({id:'sample-'+i,bank})),...loadActivityBanks()];
  for(const entry of banks){const option=el('option','',entry.bank.title);option.value=entry.id;bankSelect.append(option)}
  const use=btn('Import target words',()=>{const chosen=banks.find(x=>x.id===bankSelect.value);if(!chosen)return;const seen=new Set(),terms=[];for(const r of chosen.bank.rows){const key=bankNorm(r.term);if(!seen.has(key)){seen.add(key);terms.push(r.term+' | ')}}cards.value=terms.join('\n');$('commEditorStatus').textContent='Targets imported. Add forbidden words as appropriate; no forbidden words are inferred.'});
  const tools=row();tools.append(bankSelect,use);container.append(tools);
 }
 if(type==='roleplay'||type==='infogap'){add('roleA','Private card A',c.roleA,'textarea',4000);add('roleB','Private card B',c.roleB,'textarea',4000);add('key','Private teacher notes / answer key',c.key,'textarea',4000)}
 if(type==='picturetalk'){add('questions','Guiding questions (one per line)',c.questions.join('\n'),'textarea',3700)}
 if(type==='storytelling'){['Characters','Settings','Objects','Events'].forEach((label,i)=>add('pool'+i,label+' (one per line)',c.pools[i].join('\n'),'textarea',7500))}
 if(type==='ranking')add('options','Ranking options (one per line)',c.options.join('\n'),'textarea',3000);
 $('commEditorApply').onclick=()=>{
  try{
   bankAssert(commEditing===w&&widgets.includes(w),'The activity is no longer on this page.');
   const raw={version:1,title:fields.title.value,level:fields.level.value,task:fields.task.value,language:commLines(fields.language.value),seconds:Number(fields.seconds.value)};
   if(type==='taboo')raw.cards=commLines(fields.cards.value).map(line=>{const ix=line.indexOf('|');return {term:(ix<0?line:line.slice(0,ix)).trim(),forbidden:ix<0?'':line.slice(ix+1).trim()}});
   if(type==='roleplay'||type==='infogap')for(const key of ['roleA','roleB','key'])raw[key]=fields[key].value;
   if(type==='picturetalk')raw.questions=commLines(fields.questions.value);
   if(type==='storytelling')raw.pools=[0,1,2,3].map(i=>commLines(fields['pool'+i].value));
   if(type==='ranking')raw.options=commLines(fields.options.value);
   const config=commNormalize(type,raw);w.stop?.();w.data.commJSON=JSON.stringify(config);w.data.commState=JSON.stringify(commNewState(type,config));commEditor.close();w.body.replaceChildren();renderCommunicative(w);changed();
  }catch(error){$('commEditorStatus').textContent=error.message}
 };
 commEditor.showModal();
}
$('commEditorClose').onclick=()=>commEditor.close();
commEditor.addEventListener('close',()=>{commEditing=null;$('commEditorFields').replaceChildren();$('commEditorApply').onclick=null});
function commParkPicture(){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 640 290');svg.setAttribute('role','img');svg.setAttribute('aria-label','Original illustration of a park with a cyclist, a reader, a dog walker and a kite');svg.classList.add('comm-park');
 function node(tag,attrs){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));svg.append(n);return n}
 const rect=(x,y,width,height,fill,rx=0)=>node('rect',{x,y,width,height,fill,rx}),circle=(cx,cy,r,fill)=>node('circle',{cx,cy,r,fill}),line=(x1,y1,x2,y2,stroke,w=4)=>node('line',{x1,y1,x2,y2,stroke,'stroke-width':w,'stroke-linecap':'round'}),path=(d,fill,stroke='none',w=1)=>node('path',{d,fill,stroke,'stroke-width':w,'stroke-linejoin':'round','stroke-linecap':'round'});
 rect(0,0,640,290,'#cfe5ef');circle(553,44,27,'#f6d373');rect(0,120,640,170,'#a9cfa1');path('M0 245 Q180 150 365 204 T640 222 L640 290 H0Z','#e7d6b7');
 for(const [x,y] of [[48,108],[260,112],[590,109]]){rect(x-6,y,12,65,'#84674c');circle(x,y-20,34,'#548c64');circle(x-19,y-7,22,'#6caa78');circle(x+20,y-5,24,'#659b6a')}
 // Reader on a bench, open book.
 rect(95,162,100,12,'#9b795a',3);rect(95,180,100,9,'#836449',3);line(104,185,104,210,'#5d6570',5);line(186,185,186,210,'#5d6570',5);
 circle(143,130,13,'#c58f68');path('M131 144 L153 145 L162 177 L132 177Z','#c45555');line(142,178,160,197,'#28435b',9);line(160,197,174,197,'#28435b',7);path('M148 153 L165 148 L179 154 L160 161Z','#ffffff','#728b9d');
 // Cyclist with bicycle.
 for(const x of [278,343])node('circle',{cx:x,cy:247,r:23,fill:'none',stroke:'#32485a','stroke-width':4});
 path('M278 247 L304 210 L343 247 L299 247 L304 210 L326 210 L343 247','none','#447f93',4);line(304,210,304,201,'#32485a');line(299,200,311,200,'#32485a');line(326,210,330,200,'#32485a');line(326,200,339,200,'#32485a');
 circle(311,169,12,'#a97552');path('M299 182 L320 181 L329 205 L305 209Z','#d08c43');line(317,187,333,200,'#a97552',6);line(309,209,321,225,'#304d65',8);line(321,225,302,244,'#304d65',7);
 // Dog walker.
 circle(455,142,13,'#d7a47c');path('M442 157 L466 157 L474 197 L437 197Z','#477e83');line(448,197,441,232,'#2b4056',8);line(464,197,477,232,'#2b4056',8);line(466,166,482,187,'#d7a47c',6);line(482,187,530,222,'#745745',2);
 rect(518,220,40,19,'#9a7354',8);circle(555,217,11,'#9a7354');line(525,236,525,251,'#765337',5);line(549,236,549,251,'#765337',5);line(518,226,506,214,'#765337',4);
 // Kite and its string, held by a child.
 circle(372,123,10,'#c58f68');path('M362 134 L382 134 L387 169 L357 169Z','#e0ab52');line(366,169,363,194,'#435973',6);line(379,169,382,194,'#435973',6);line(380,140,394,127,'#c58f68',5);path('M394 127 Q429 83 460 53','none','#64788e',1.5);path('M460 23 L480 49 L460 75 L440 49Z','#c95464','#ffffff',2);line(440,49,480,49,'#ffffff',1.5);line(460,23,460,75,'#ffffff',1.5);
 return svg
}
function renderCommunicative(w){
 const b=w.body,d=w.data,t=w.type;b.classList.add('activity-body','comm-activity');
 let config,state;
 try{config=commDecode(t,d.commJSON);state=commReadState(t,config,d.commState)}catch{b.append(el('div','activity-clue','This activity needs valid content.'),btn('Edit speaking task',()=>commEdit(w),'editonly'));return}
 d.commJSON=JSON.stringify(config);d.commState=JSON.stringify(state);
 let running=false,interval=null,deadline=0;
 const header=el('div','comm-header'),heading=el('div','comm-heading'),timer=el('div','comm-timer');heading.append(el('div','activity-eyebrow',defs[t][0]+' · '+config.level),el('div','comm-title',config.title));timer.setAttribute('aria-label','Remaining time');header.append(heading,timer);
 const task=el('div','comm-task',config.task),display=el('div','comm-display'),language=el('div','comm-language'),controls=row(),editing=row();
 if(config.language.length){language.append(el('div','comm-section-label','Useful language'));for(const phrase of config.language)language.append(el('div','comm-phrase',phrase))}
 editing.classList.add('editonly');editing.append(btn('Edit speaking task',()=>commEdit(w)));b.append(header,task,display);if(config.language.length)b.append(language);b.append(controls,editing);
 function store(){d.commState=JSON.stringify(state)}
 function save(){store();changed()}
 function showTime(){timer.textContent=fmt(state.remaining);timer.dataset.ended=String(state.remaining===0)}
 function stop(){if(running)state.remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));running=false;clearInterval(interval);interval=null;start.textContent='Start';showTime();store()}
 function tick(){if(!running)return;state.remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));showTime();store();if(!state.remaining){stop();tone();save()}}
 const start=btn('Start',()=>{if(running){stop();save();return}if(!state.remaining)state.remaining=config.seconds;running=true;deadline=Date.now()+state.remaining*1000;start.textContent='Pause';interval=setInterval(tick,200);tick();save()},'primary');
 controls.append(start,btn('Reset timer',()=>{stop();state.remaining=config.seconds;showTime();save()}));
 w.stop=stop;w.cleanup=()=>{clearInterval(interval);if(commPrivate.open&&commPrivate.dataset.widget===String(w.id))commClosePrivate()};
 function update(fn){fn();draw();save()}
 function privateCard(kind){
  if(t==='taboo'){
   const card=config.cards[state.order[state.cursor]],content=el('div','comm-private-card');
   content.append(el('div','comm-section-label','Target word · private'),el('div','comm-secret',card.term),el('div','comm-section-label','Forbidden words'));
   content.append(el('p','',card.forbidden?card.forbidden.split(';').join(' · '):'No additional forbidden words; do not say the target.'));
   const answer=(correct)=>{commAdvanceTaboo(state,config,correct);draw();save();privateCard('taboo')};
   if(commOpenPrivate('Taboo · clue giver',content,[btn('Correct +1',()=>answer(true),'primary'),btn('Pass',()=>answer(false)),btn('Reveal target to class',()=>{if(!confirm('Show the target word on the shared board?'))return;state.revealed=true;draw();save();commClosePrivate()})]))commPrivate.dataset.widget=String(w.id);
   return
  }
  const key=kind==='key',label=key?'Teacher notes / answer key':'Student '+kind,body=key?(config.key||'No teacher notes have been added.'):config['role'+kind];
  const content=el('div','comm-private-card');content.append(el('div','comm-section-label',label),el('p','comm-private-task',config.task),el('p','comm-private-body',body));
  const actions=key?[]:[btn('Open printable card',()=>commPrintCard(config.title+' · Student '+kind,config.task,body),'primary')];
  if(commOpenPrivate(config.title+' · '+label,content,actions))commPrivate.dataset.widget=String(w.id)
 }
 if(t==='taboo'){
  editing.append(btn('Open private clue card',()=>privateCard('taboo')));
  controls.append(btn('Switch team',()=>update(()=>{state.team=1-state.team;state.revealed=false})),btn('Next card',()=>update(()=>commAdvanceTaboo(state,config,false))),btn('Reset scores',()=>{if(confirm('Reset both team scores?'))update(()=>{state.scores=[0,0]})}))
 }
 if(t==='roleplay'||t==='infogap')editing.append(btn('Private card A',()=>privateCard('A')),btn('Private card B',()=>privateCard('B')),btn('Teacher notes / answer key',()=>privateCard('key')));
 if(t==='picturetalk'){editing.append(btn('Choose / replace picture',()=>pickImage(w)),btn('Use sample picture',()=>{d.src='';d.alt='';draw();save()}));w.refreshImage=()=>draw()}
 if(t==='storytelling')controls.append(btn('New story',()=>update(()=>{state.story=commNewState(t,config).story})));
 if(t==='ranking')controls.append(btn('Reset ranking',()=>update(()=>{state.order=config.options.map((_,i)=>i)})));
 function draw(){
  display.replaceChildren();
  if(t==='taboo'){
   const scores=el('div','comm-scores');for(const [i,label] of ['Team A','Team B'].entries()){const box=el('div','comm-score'+(state.team===i?' current':''));box.append(el('span','',label),el('strong','',String(state.scores[i])));scores.append(box)}
   display.append(scores,el('div','comm-public-prompt',state.revealed?config.cards[state.order[state.cursor]].term:'Guess the secret word'),el('div','comm-muted','Card '+(state.cursor+1)+' / '+config.cards.length+' · '+(state.team===0?'Team A':'Team B')+' playing'));
  }else if(t==='roleplay'||t==='infogap'){
   const roles=el('div','comm-roles');for(const label of ['Student A','Student B']){const card=el('div','comm-role');card.append(el('strong','',label),el('span','','Use your separate task card.'));roles.append(card)}display.append(roles,el('div','comm-muted',t==='infogap'?'Ask for missing details. Do not show your card to your partner.':'Listen, negotiate and agree on a plan.'));
  }else if(t==='picturetalk'){
   const image=el('div','comm-picture');if(d.src&&safeImage(d.src)){const img=el('img');img.src=d.src;img.alt=d.alt||'Picture for speaking practice';image.append(img)}else image.append(commParkPicture());
   const questions=el('ol','comm-questions');for(const question of config.questions)questions.append(el('li','',question));display.append(image,questions);
  }else if(t==='storytelling'){
   const grid=el('div','comm-story');['Character','Setting','Object','Event'].forEach((label,i)=>{const card=el('div','comm-story-card');card.append(el('span','comm-section-label',label),el('strong','',config.pools[i][state.story[i]]));grid.append(card)});display.append(grid)
  }else if(t==='ranking'){
   const list=el('ol','comm-ranking');state.order.forEach((id,index)=>{const item=el('li','comm-rank-row'),label=el('span','comm-rank-label',config.options[id]),actions=el('span','comm-rank-actions');
    const up=btn('↑',()=>move(index,-1,id)),down=btn('↓',()=>move(index,1,id));up.setAttribute('aria-label','Move '+config.options[id]+' up');down.setAttribute('aria-label','Move '+config.options[id]+' down');up.disabled=index===0;down.disabled=index===state.order.length-1;actions.append(up,down);item.append(label,actions);list.append(item)
   });display.append(list);
   function move(i,delta,id){update(()=>{state.order=commMoveRank(state.order,i,delta)});const label='Move '+config.options[id]+(delta<0?' up':' down');const buttons=[...display.querySelectorAll('button')];(buttons.find(x=>x.getAttribute('aria-label')===label&&!x.disabled)||buttons.find(x=>x.getAttribute('aria-label')==='Move '+config.options[id]+(delta<0?' down':' up')))?.focus()}
  }
 }
 showTime();draw();
}
