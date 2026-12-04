// Pronunciation studio: conventional British English teaching inventory, original exercises.
// The inventory is a teaching model, not an assertion that all speakers use 44 contrasts.
const pronunciationTypes=['pronunciation'];
const pronunciationDescriptions={pronunciation:'Phonemic chart, listening contrasts, stress, syllables and connected speech'};
defs.pronunciation=['Pronunciation studio','/ə/',850,650];specialTypes.push('pronunciation');
const pronChart=[
 ['Pure vowels',[['iː','sheep'],['ɪ','ship'],['ʊ','book'],['uː','food'],['e','bed'],['ə','about'],['ɜː','bird'],['ɔː','door'],['æ','cat'],['ʌ','cup'],['ɑː','car'],['ɒ','hot']]],
 ['Diphthongs',[['ɪə','near'],['eɪ','day'],['ʊə','tour'],['ɔɪ','boy'],['əʊ','go'],['eə','hair'],['aɪ','my'],['aʊ','now']]],
 ['Consonants',[['p','pen'],['b','book'],['t','tea'],['d','dog'],['tʃ','chair'],['dʒ','job'],['k','key'],['ɡ','go'],['f','fish'],['v','van'],['θ','think'],['ð','this'],['s','sun'],['z','zoo'],['ʃ','shoe'],['ʒ','vision'],['m','man'],['n','no'],['ŋ','sing'],['h','hat'],['l','leg'],['r','red'],['w','wet'],['j','yes']]]
];
const pronModes=['chart','pairs','stress','syllables','sentence','connected','endings'];
const pronLabels={chart:'Phonemic chart',pairs:'Minimal pairs',stress:'Word stress',syllables:'Syllables',sentence:'Sentence stress',connected:'Connected speech',endings:'Ending sounds'};
const pronSamples={
 pairs:[
 ['ship','sheep','/ɪ/ – /iː/'],['full','fool','/ʊ/ – /uː/'],['bed','bad','/e/ – /æ/'],['hat','hut','/æ/ – /ʌ/'],['thin','tin','/θ/ – /t/'],['three','tree','/θ/ – /t/'],['then','den','/ð/ – /d/'],['vest','best','/v/ – /b/'],['sip','zip','/s/ – /z/'],['rice','rise','/s/ – /z/'],['cheap','sheep','/tʃ/ – /ʃ/'],['wet','vet','/w/ – /v/']
 ],
 stress:[['TA','ble'],['a','BOUT'],['ba','NA','na'],['PHO','to','graph'],['pho','TOG','ra','phy'],['in','for','MA','tion'],['un','der','STAND'],['im','POR','tant'],['com','MU','ni','cate'],['op','por','TU','ni','ty']],
 syllables:[['book'],['teach','er'],['win','dow'],['ba','na','na'],['el','e','phant'],['in','for','ma','tion'],['op','por','tu','ni','ty']],
 sentence:[['I wanted the BLUE bag.','Which colour did you want?'],['I wanted the blue BAG.','Which object did you want?'],['SHE borrowed the book.','Who borrowed it?'],['She BORROWED the book.','Did she buy it?'],['We need it TODAY.','When do you need it?']],
 connected:[['an apple','an‿apple','Link a final consonant to the following vowel.'],['pick it up','pick‿it‿up','Practise linking across both word boundaries.'],['a cup of tea','a cup of TEA','Of may have a weak form /əv/; the main stress depends on meaning.'],['I can swim','I can SWIM','In an unstressed position, can is often /kən/.'],['next day','next day','In rapid speech, /t/ may be omitted in this consonant cluster.'],['ten boys','ten boys','In connected speech, /n/ may assimilate towards /m/ before /b/.']],
 endings:[['walked','/t/','Regular -ed'],['washed','/t/','Regular -ed'],['played','/d/','Regular -ed'],['cleaned','/d/','Regular -ed'],['wanted','/ɪd/','Regular -ed'],['needed','/ɪd/','Regular -ed'],['cats','/s/','Plural / third-person -s'],['books','/s/','Plural / third-person -s'],['dogs','/z/','Plural / third-person -s'],['plays','/z/','Plural / third-person -s'],['buses','/ɪz/','Plural / third-person -s'],['watches','/ɪz/','Plural / third-person -s']]
};
function pronText(v,max){bankAssert(typeof v==='string'&&v.trim().length>0&&v.trim().length<=max,'Invalid pronunciation text.');return v.trim()}
function pronNormalize(mode,rows){
 bankAssert(pronModes.includes(mode)&&mode!=='chart'&&Array.isArray(rows)&&rows.length>=1&&rows.length<=100,'Use 1–100 exercise entries.');
 return rows.map(r=>{
  bankAssert(Array.isArray(r),'Invalid exercise entry.');
  if(mode==='stress'||mode==='syllables'){
   bankAssert(r.length>=1&&r.length<=12,'Use 1–12 syllables.');
   const a=r.map(v=>pronText(v,60));
   if(mode==='stress')bankAssert(a.filter(v=>v===v.toLocaleUpperCase('en')&&v!==v.toLocaleLowerCase('en')).length===1,'Mark exactly one stressed syllable in CAPITALS.');
   return a
  }
  bankAssert(r.length===(mode==='sentence'?2:3),'Incorrect number of columns.');
  const a=r.map(v=>pronText(v,450));
  if(mode==='pairs')bankAssert(bankNorm(a[0])!==bankNorm(a[1]),'Minimal pair words must differ.');
  if(mode==='endings')bankAssert((a[2]==='Regular -ed'&&['/t/','/d/','/ɪd/'].includes(a[1]))||(a[2]==='Plural / third-person -s'&&['/s/','/z/','/ɪz/'].includes(a[1])),'Use the specified ending sound and category.');
  return a
 })
}
function pronDecode(text){
 bankAssert(typeof text==='string'&&text.length<=180000,'Invalid pronunciation exercises.');
 const raw=JSON.parse(text);bankAssert(raw&&raw.version===1&&raw.banks&&typeof raw.banks==='object','Invalid pronunciation studio.');
 const banks={};for(const mode of pronModes.slice(1))banks[mode]=pronNormalize(mode,raw.banks[mode]);
 return {version:1,banks}
}
function pronDefault(){return {pronJSON:JSON.stringify({version:1,banks:pronSamples}),pronState:''}}
function pronReadState(config,text){
 const fallback={mode:'chart',sound:'iː',index:0,reveal:false,selected:-1,target:0,correct:0,attempted:0};
 try{
  const s=JSON.parse(text);if(!s||typeof s!=='object')return fallback;
  const mode=pronModes.includes(s.mode)?s.mode:'chart',rows=config.banks[mode]||[];
  const valid=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  return {mode,sound:pronChart.flatMap(g=>g[1]).some(x=>x[0]===s.sound)?s.sound:'iː',index:valid(s.index,0,Math.max(0,rows.length-1))?s.index:0,reveal:s.reveal===true,selected:valid(s.selected,-1,12)?s.selected:-1,target:s.target===1?1:0,correct:valid(s.correct,0,10000)?s.correct:0,attempted:valid(s.attempted,0,10000)?s.attempted:0}
 }catch{return fallback}
}
function pronExpected(mode,row,target){if(mode==='pairs')return target;if(mode==='stress')return row.findIndex(v=>v===v.toLocaleUpperCase('en')&&v!==v.toLocaleLowerCase('en'));if(mode==='syllables')return row.length-1;if(mode==='endings')return (row[2]==='Regular -ed'?['/t/','/d/','/ɪd/']:['/s/','/z/','/ɪz/']).indexOf(row[1]);return -1}
function pronParse(mode,text){return pronNormalize(mode,text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>x.split('|').map(v=>v.trim())))}
function validatePronunciationWidget(d){
 const config=pronDecode(d.pronJSON);bankAssert(d.pronState===undefined||typeof d.pronState==='string'&&d.pronState.length<=8000,'Invalid pronunciation progress.');
 d.pronJSON=JSON.stringify(config);d.pronState=JSON.stringify(pronReadState(config,d.pronState))
}
