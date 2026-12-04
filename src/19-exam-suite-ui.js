// Exam-format classroom practice: original drills, private notes and local timer.
function closeSuiteDialogs(){for(const id of ['suiteEditor','suitePrivate'])if($(id).open)$(id).close()}
function suitePrivateView(title,content){
 if(document.body.classList.contains('present')){note('Exit single-screen presentation before opening private notes.');return}
 $('suitePrivateTitle').textContent=title;$('suitePrivateText').textContent=content||'No private notes for this task.';$('suitePrivate').showModal()
}
$('suitePrivateClose').onclick=()=>$('suitePrivate').close();
$('suitePrivate').addEventListener('close',()=>{$('suitePrivateText').textContent=''});
$('suiteEditorClose').onclick=()=>$('suiteEditor').close();
$('suiteEditor').addEventListener('close',()=>{$('suiteEditorFields').replaceChildren();$('suiteEditorApply').onclick=null});
function renderExamSuite(w){
 const b=w.body,d=w.data;b.classList.add('activity-body','suite-body');
 let c,s;
 try{c=suiteDecode(d.suiteJSON);s=suiteReadState(c,d.suiteState)}catch{Object.assign(d,suiteDefault());c=suiteDecode(d.suiteJSON);s=suiteInitial(c)}
 let running=false,interval=null,deadline=0;
 const selectors=el('div','suite-selectors editonly'),level=el('select'),sample=el('select');
 level.setAttribute('aria-label','Exam qualification');sample.setAttribute('aria-label','Practice task');
 function opt(value,label){const o=el('option','',label);o.value=value;return o}
 for(const name of suiteLevels)level.append(opt(name,name));selectors.append(level,sample);
 const header=el('div','comm-header'),heading=el('div','comm-heading'),tag=el('div','activity-eyebrow'),title=el('div','comm-title'),timer=el('div','comm-timer');timer.setAttribute('aria-label','Practice time remaining');heading.append(tag,title);header.append(heading,timer);
 const instructions=el('div','suite-instructions'),passage=el('div','suite-passage'),display=el('div','suite-display'),feedback=el('div','suite-feedback'),controls=row(),editing=row();
 feedback.setAttribute('role','status');editing.classList.add('editonly');
 b.append(selectors,header,el('div','suite-disclaimer','Original short practice task · not an official Cambridge paper or score'),instructions,passage,display,feedback,controls,editing);
 function store(){d.suiteJSON=JSON.stringify(c);d.suiteState=JSON.stringify(s)}
 function save(){store();changed()}
 function showTime(){timer.textContent=fmt(s.remaining);timer.dataset.ended=String(s.remaining===0)}
 function stop(){if(running)s.remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));running=false;clearInterval(interval);interval=null;store();showTime();start.textContent='Start'}
 function tick(){if(!running)return;s.remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));showTime();store();if(!s.remaining){stop();tone();save()}}
 const start=btn('Start',()=>{if(running){stop();save();return}if(!s.remaining)s.remaining=s.decision?60:c.seconds;deadline=Date.now()+s.remaining*1000;running=true;start.textContent='Pause';interval=setInterval(tick,200);tick();save()},'primary');
 function refreshSelectors(){level.value=c.level;sample.replaceChildren(opt('current','Current task · '+c.title));for(let i=0;i<examSuiteSamples.length;i++){const t=examSuiteSamples[i];if(t.level===level.value)sample.append(opt(String(i),t.skill+' · '+t.title))}sample.value='current'}
 level.onchange=()=>{sample.replaceChildren(opt('current','Choose a sample…'));for(let i=0;i<examSuiteSamples.length;i++){const t=examSuiteSamples[i];if(t.level===level.value)sample.append(opt(String(i),t.skill+' · '+t.title))}};
 function hasProgress(){return s.responses.some(Boolean)||s.checked.some(Boolean)||s.revealed.some(Boolean)||s.draft||s.plan||s.remaining!==c.seconds||s.decision}
 sample.onchange=()=>{if(sample.value==='current')return;const next=examSuiteSamples[Number(sample.value)];if(!next)return;if(hasProgress()&&!confirm('Replace this practice task and its progress?')){refreshSelectors();return}stop();c=suiteNormalize(next);s=suiteInitial(c);refreshSelectors();draw();save()};
 w.stop=()=>{stop();try{window.speechSynthesis?.cancel()}catch{}};w.cleanup=w.stop;
 function update(fn){fn();draw();save()}
 function editTask(){
  if(document.body.classList.contains('present'))return;
  stop();const container=$('suiteEditorFields');container.replaceChildren();$('suiteEditorStatus').textContent='';
  const fields={};
  function add(key,label,value,kind='textarea',limit=16000){const f=commField(label,String(value),kind,limit);if(kind==='number'){f.input.min=15;f.input.max=7200}fields[key]=f.input;container.append(f.wrap)}
  add('title','Task title',c.title,'text',100);add('instructions','Public instructions',c.instructions,'textarea',1800);add('passage','Public reading material / prompt',c.passage);
  add('teacher',c.skill==='Listening'?'Private listening transcript':'Private teacher notes / feedback',c.teacher);
  add('seconds','Practice duration (seconds)',c.seconds,'number');
  const qs=el('div','suite-editor-questions');const rows=[];
  function addQ(q){
   const section=el('fieldset','suite-editor-question');section.append(el('legend','','Question '+(rows.length+1)));
   const row={section};
   function qf(key,label,value,limit){const f=commField(label,value,'textarea',limit);row[key]=f.input;section.append(f.wrap)}
   qf('prompt','Question / gap / sentence stem',q.prompt,1800);qf('answers','Accepted answers (one per line)',q.answers.join('\n'),7500);qf('choices','Choices (one per line; leave blank for typed response)',q.choices.join('\n'),7500);qf('explanation','Private explanation',q.explanation,1200);qf('keyword','Required unchanged key word (optional)',q.keyword,60);
   const nums=el('div','suite-num-fields');
   for(const [key,label] of [['min','Min answer words'],['max','Max answer words']]){const wrap=el('label','comm-field',label),input=el('input');input.type='number';input.min=0;input.max=20;input.value=String(q[key]);input.setAttribute('aria-label',label);wrap.append(input);nums.append(wrap);row[key]=input}
   section.append(nums,btn('Remove question',()=>{if(rows.length<=1)return;rows.splice(rows.indexOf(row),1);section.remove();rows.forEach((v,i)=>{v.section.querySelector('legend').textContent='Question '+(i+1)})}));rows.push(row);qs.append(section)
  }
  if(c.questions.length){c.questions.forEach(addQ);container.append(qs,btn('Add question',()=>{if(rows.length<30)addQ(suiteQ('New question','Answer'))}))}
  $('suiteEditorApply').onclick=()=>{
   try{bankAssert(widgets.includes(w),'The task is no longer active.');const next={...c,title:fields.title.value,instructions:fields.instructions.value,passage:fields.passage.value,teacher:fields.teacher.value,seconds:Number(fields.seconds.value),questions:rows.map(r=>({prompt:r.prompt.value,answers:commLines(r.answers.value),choices:commLines(r.choices.value),explanation:r.explanation.value,keyword:r.keyword.value,min:Number(r.min.value),max:Number(r.max.value)}))};c=suiteNormalize(next);s=suiteInitial(c);$('suiteEditor').close();refreshSelectors();draw();save()}catch(error){$('suiteEditorStatus').textContent=error.message}
  };
  $('suiteEditor').showModal()
 }
 function draw(){
  tag.textContent=c.level+' · '+c.part;title.textContent=c.title;instructions.textContent=c.instructions;passage.textContent=c.passage;
  display.replaceChildren();feedback.textContent='';controls.replaceChildren(start,btn('Reset timer',()=>{stop();s.remaining=s.decision?60:c.seconds;showTime();save()}));editing.replaceChildren(btn('Edit practice task',editTask));
  if(c.teacher)editing.append(btn(c.skill==='Listening'?'Private listening script':'Private teacher notes',()=>suitePrivateView(c.title,c.teacher)));
  if(c.skill==='Listening'){const voiceStatus=el('div','pron-audio-status editonly');editing.append(btn('Play device reading',()=>pronSpeak(c.teacher,voiceStatus)),btn('Stop reading',()=>window.speechSynthesis?.cancel()),voiceStatus);display.append(el('div','suite-muted','Teacher reads the private script twice, or uses optional local device speech. For authentic recordings, use the existing Audio widget.'))}
  if(c.questions.length){
   const i=s.index,q=c.questions[i],checked=s.checked[i],shown=s.revealed[i],response=s.responses[i],correct=checked&&suiteAnswerOK(q,response);
   display.append(el('div','suite-muted','Question '+(i+1)+' / '+c.questions.length),el('div','suite-question',q.prompt));
   if(q.choices.length){const choices=el('div','suite-choices');q.choices.forEach((choice,j)=>{const picked=bankNorm(choice)===bankNorm(response),answer=q.answers.some(a=>bankNorm(a)===bankNorm(choice));const button=btn(String.fromCharCode(65+j)+'. '+choice,()=>update(()=>{s.responses[i]=choice;s.checked[i]=false;s.revealed[i]=false}),'suite-choice'+(picked?' selected':'')+(shown&&answer?' correct':''));button.setAttribute('aria-pressed',String(picked));choices.append(button)});display.append(choices)}
   else{
    const input=field(response);input.maxLength=600;input.setAttribute('aria-label','Practice answer');input.placeholder='Type an answer';input.oninput=()=>{s.responses[i]=input.value;s.checked[i]=false;s.revealed[i]=false;store();typingChanged();feedback.textContent='';display.querySelector('.suite-answer')?.remove();const echo=display.querySelector('.suite-response');if(echo)echo.textContent='Response: '+input.value};display.append(input);
    if(response)display.append(el('div','suite-response','Response: '+response))
   }
   if(q.min||q.max)display.append(el('div','suite-muted',(q.min||1)+'–'+(q.max||20)+' words · classroom count; teacher verifies exam-specific conventions'));
   if(shown){display.append(el('div','suite-answer','Accepted: '+q.answers.join(' / ')+(q.explanation?'\n'+q.explanation:'')))}
   const attempted=s.checked.filter(Boolean).length,score=c.questions.filter((q,j)=>s.checked[j]&&suiteAnswerOK(q,s.responses[j])).length;
   feedback.textContent=(checked?(correct?'Accepted. ':'Not in the answer key — discuss alternatives. '):'')+'Classroom checks: '+score+' / '+attempted;
   controls.append(btn('Check answer',()=>update(()=>{s.checked[i]=true})),btn(shown?'Hide answer':'Reveal answer',()=>update(()=>{s.revealed[i]=!s.revealed[i]})),btn('Previous',()=>update(()=>{s.index=(i+c.questions.length-1)%c.questions.length})),btn('Next',()=>update(()=>{s.index=(i+1)%c.questions.length}),'primary'));
  }else if(c.skill==='Writing'){
   const wordLabel=el('div','suite-wordcount');const target=c.level==='B1 Preliminary'?'About 100 words':c.wordMax?c.wordMin+'–'+c.wordMax+' words':c.wordMin+'+ words';
   function count(){wordLabel.textContent=suiteWordCount(s.draft)+' words · target: '+target+' (approximate count)'}
   display.append(wordLabel);count();
   const privateArea=el('div','suite-private-draft editonly');
   for(const [key,label,max] of [['plan','Planning notes (teacher screen)',6000],['draft','Writing draft (teacher screen)',12000]]){const f=commField(label,s[key],'textarea',max);f.input.oninput=()=>{s[key]=f.input.value;store();typingChanged();count()};privateArea.append(f.wrap)}
   display.append(privateArea,el('div','suite-muted','Plan, write and review. Use teacher feedback rather than an automatic exam grade.'));
  }else if(c.skill==='Speaking'){
   if(suiteHasDecision(c)){display.append(el('div','suite-stage',s.decision?'Stage 2 · Decision: agree which option(s) should take priority and justify your choice.':'Stage 1 · Discussion: explore the options and respond to your partner.'));controls.append(btn(s.decision?'Back to discussion':'Begin 1-minute decision',()=>{stop();s.decision=!s.decision;s.remaining=s.decision?60:c.seconds;draw();save()}))}
   display.append(el('div','suite-muted','Teacher-led practice. Assess interaction, language and intelligibility; no automatic speaking score.'));
  }
  controls.append(btn('Reset task',()=>{if(hasProgress()&&!confirm('Reset the responses and timer?'))return;stop();s=suiteInitial(c);draw();save()}));showTime();store()
 }
 refreshSelectors();draw()
}
