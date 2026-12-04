// Pronunciation studio. Speech synthesis is optional and restricted to local English voices.
// No recording, speech recognition, network audio or automatic pronunciation grading.
function pronSpeak(text,status,rate=1){
 const synth=window.speechSynthesis;
 if(!synth||typeof SpeechSynthesisUtterance!=='function'){status.textContent='Audio unavailable — teacher models the word.';return false}
 const voices=synth.getVoices().filter(v=>v.localService===true&&/^en(?:[-_]|$)/i.test(v.lang));
 const voice=voices.find(v=>/^en[-_]GB$/i.test(v.lang))||voices[0];
 if(!voice){status.textContent='No local English voice available. Teacher models the word.';return false}
 try{
  synth.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=rate;
  u.onerror=()=>{if(status.isConnected)status.textContent='Audio unavailable — teacher models the word.'};
  status.textContent='Device voice: '+voice.lang+' · synthetic example, not a phoneme recording';
  synth.speak(u);return true
 }catch{status.textContent='Audio unavailable — teacher models the word.';return false}
}
function renderPronunciation(w){
 const b=w.body,d=w.data;b.classList.add('activity-body','pron-studio');
 let config,state;
 try{config=pronDecode(d.pronJSON);state=pronReadState(config,d.pronState)}catch{Object.assign(d,pronDefault());config=pronDecode(d.pronJSON);state=pronReadState(config,d.pronState)}
 const title=el('div','activity-eyebrow','Pronunciation studio · English sounds and rhythm'),nav=el('select','editonly');
 nav.setAttribute('aria-label','Pronunciation activity');
 for(const m of pronModes){const o=el('option','',pronLabels[m]);o.value=m;nav.append(o)}nav.value=state.mode;
 const heading=el('div','pron-heading'),display=el('div','pron-display'),feedback=el('div','pron-feedback'),controls=row(),audioStatus=el('div','pron-audio-status editonly');
 feedback.setAttribute('role','status');audioStatus.setAttribute('role','status');
 b.append(title,nav,heading,display,feedback,controls,audioStatus);
 let rate=1;
 function save(){d.pronJSON=JSON.stringify(config);d.pronState=JSON.stringify(state);changed()}
 function resetQuestion(){state.reveal=false;state.selected=-1;state.target=Math.random()<.5?0:1;audioStatus.textContent=''}
 function update(fn){fn();draw();save()}
 function cancelAudio(){try{window.speechSynthesis?.cancel()}catch{}}
 w.stop=cancelAudio;w.cleanup=cancelAudio;
 nav.onchange=()=>{cancelAudio();update(()=>{state.mode=nav.value;state.index=0;state.correct=0;state.attempted=0;resetQuestion()})};
 function option(label,fn,selected=false){const button=btn(label,fn,'pron-option'+(selected?' selected':''));button.setAttribute('aria-pressed',String(selected));return button}
 function play(text,label='Listen to example'){controls.append(btn(label,()=>pronSpeak(text,audioStatus,rate)))}
 function soundButtons(){const grid=el('div','pron-chart');for(const [group,entries] of pronChart){const section=el('div','pron-chart-group'),tiles=el('div','pron-sounds');section.append(el('div','pron-group-label',group));for(const [symbol,word] of entries){const button=option(symbol,()=>update(()=>{state.sound=symbol}),state.sound===symbol);button.setAttribute('aria-label','Sound '+symbol+' as in '+word);tiles.append(button)}section.append(tiles);grid.append(section)}display.append(grid)}
 function editBank(){
  if(document.body.classList.contains('present')||state.mode==='chart')return;
  const mode=state.mode,dialog=$('pronEditor'),editor=$('pronRows');
  $('pronEditorTitle').textContent='Edit '+pronLabels[mode].toLowerCase();
  const hints={pairs:'First word | second word | sound contrast. Use genuine minimal pairs.',stress:'Separate syllables with | and mark one primary-stressed syllable in CAPITALS.',syllables:'Separate spoken syllables with |. Verify the count for the intended accent.',sentence:'Sentence with the focus word in CAPITALS | context question.',connected:'Plain phrase | marked phrase | explanation.',endings:'Word | /t/, /d/, /ɪd/, /s/, /z/ or /ɪz/ | Regular -ed or Plural / third-person -s'};
  $('pronEditorHint').textContent=hints[mode];$('pronEditorStatus').textContent='';editor.value=config.banks[mode].map(r=>r.join(' | ')).join('\n');
  $('pronApply').onclick=()=>{try{if(!widgets.includes(w)||state.mode!==mode)throw Error('This activity is no longer active.');const rows=pronParse(mode,editor.value);const next=pronDecode(JSON.stringify({version:1,banks:{...config.banks,[mode]:rows}}));config=next;state.index=0;state.correct=0;state.attempted=0;resetQuestion();dialog.close();draw();save()}catch(error){$('pronEditorStatus').textContent=error.message}};
  dialog.showModal();
 }
 function choose(i){
  if(state.selected>=0||state.reveal)return;
  state.selected=i;state.attempted=Math.min(10000,state.attempted+1);
  if(i===pronExpected(state.mode,config.banks[state.mode][state.index],state.target))state.correct=Math.min(10000,state.correct+1);
 }
 function draw(){
  heading.textContent=pronLabels[state.mode];display.replaceChildren();controls.replaceChildren();feedback.textContent='';
  const speed=btn(rate===1?'Speed: normal':'Speed: slow',()=>{rate=rate===1?.8:1;speed.textContent=rate===1?'Speed: normal':'Speed: slow'});
  if(state.mode==='chart'){
   soundButtons();const pair=pronChart.flatMap(g=>g[1]).find(x=>x[0]===state.sound);
   const detail=el('div','pron-sound-detail');detail.append(el('strong','','/'+pair[0]+'/'),el('span','',pair[1]));display.append(detail,el('div','pron-muted','Conventional 44-symbol British English teaching chart. Sound systems vary by accent, especially centring diphthongs.'));
   play(pair[1]);controls.append(speed);return
  }
  const mode=state.mode,rows=config.banks[mode],r=rows[state.index],expected=pronExpected(mode,r,state.target),answered=state.selected>=0||state.reveal;
  const prompt=el('div','pron-prompt'),options=el('div','pron-options');
  display.append(el('div','pron-progress','Item '+(state.index+1)+' / '+rows.length),prompt);
  function quiz(labels){
   labels.forEach((label,i)=>{const button=option(label,()=>update(()=>choose(i)),state.selected===i);button.disabled=answered;button.classList.toggle('correct',answered&&i===expected);button.classList.toggle('incorrect',state.selected===i&&i!==expected);options.append(button)});
   display.append(options);
   if(answered)feedback.textContent=state.selected<0?'Answer revealed':state.selected===expected?'Correct!':'Not quite — compare the highlighted answer.';
   feedback.textContent+=(feedback.textContent?' · ':'')+'Score '+state.correct+' / '+state.attempted;
  }
  if(mode==='pairs'){
   prompt.textContent='Which word did you hear?';quiz(r.slice(0,2));if(answered)display.append(el('div','pron-explanation','Contrast: '+r[2]+' · target: '+r[state.target]));
   play(r[state.target],'Play hidden target');controls.append(btn('Hear both words',()=>pronSpeak(r[0]+'. '+r[1]+'.',audioStatus,rate)));
   controls.append(btn('Teacher: view target',()=>{if(document.body.classList.contains('present'))return;$('pronTargetText').textContent=r[state.target];$('pronTarget').showModal()},'editonly'));
  }else if(mode==='stress'){
   prompt.textContent=r.join('').toLowerCase();quiz(r.map(v=>v.toLowerCase()));display.append(el('div','pron-muted','Choose the syllable carrying primary stress.'));play(r.join('').toLowerCase())
  }else if(mode==='syllables'){
   prompt.textContent=r.join('');quiz(Array.from({length:Math.max(5,r.length)},(_,i)=>String(i+1)));
   if(answered)display.append(el('div','pron-explanation',r.join(' · ')));play(r.join(''))
  }else if(mode==='endings'){
   prompt.textContent=r[0];display.append(el('div','pron-muted',r[2]));quiz(r[2]==='Regular -ed'?['/t/','/d/','/ɪd/']:['/s/','/z/','/ɪz/']);play(r[0])
  }else if(mode==='sentence'){
   prompt.textContent=r[0].toLowerCase().replace(/^i\b/,'I');display.append(el('div','pron-context',r[1]),el('div','pron-muted','Which word should carry the main emphasis in this context?'));
   if(state.reveal)display.append(el('div','pron-explanation',r[0]));play(r[0].toLowerCase(),'Listen to sentence')
  }else{
   prompt.textContent=r[0];display.append(el('div','pron-muted','Say the phrase naturally. Discuss how the words connect.'));
   if(state.reveal)display.append(el('div','pron-explanation',r[1]),el('div','pron-context',r[2]));play(r[0],'Listen to phrase')
  }
  controls.append(speed,btn('Reveal answer',()=>update(()=>{state.reveal=true})),btn('Previous',()=>{cancelAudio();update(()=>{state.index=(state.index+rows.length-1)%rows.length;resetQuestion()})}),btn('Next',()=>{cancelAudio();update(()=>{state.index=(state.index+1)%rows.length;resetQuestion()})},'primary'),btn('Reset score',()=>update(()=>{state.correct=0;state.attempted=0;resetQuestion()})),btn('Edit exercise',editBank,'editonly'));
  if(mode==='sentence'||mode==='connected')display.append(el('div','pron-muted','Device audio may not reproduce the marked stress or connected-speech feature; teacher modelling is recommended.'));
 }
 draw();
}
$('pronClose').onclick=()=>$('pronEditor').close();
$('pronEditor').addEventListener('close',()=>{$('pronApply').onclick=null;$('pronRows').value=''});
$('pronTargetClose').onclick=()=>$('pronTarget').close();
$('pronTarget').addEventListener('close',()=>{$('pronTargetText').textContent=''});
function closePronDialogs(){if($('pronEditor').open)$('pronEditor').close();if($('pronTarget').open)$('pronTarget').close()}
