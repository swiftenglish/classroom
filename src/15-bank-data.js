// Reusable, portable ELT activity data. No DOM or network dependencies in this section.
const bankActivityTypes=['matching','sorting','gapfill','flashcards','wheel','memory'];
const bankLevels=['Mixed','Pre-A1','A1','A2','B1','B2','C1','C2'];
const bankFields=['term','meaning','category','gap','answers'];
const bankLimit=100,bankJSONLimit=180000,bankStorageKey='swift-classroom-activity-banks-v1';
const bankFieldLimits={term:180,meaning:450,category:80,gap:650,answers:300};
function bankAssert(ok,message){if(!ok)throw new Error(message)}
function bankText(value,limit,label){bankAssert(typeof value==='string',label+' must be text.');const text=value.trim();bankAssert(text.length<=limit,label+' exceeds '+limit+' characters.');return text}
function normalizeBank(raw){
 bankAssert(raw&&typeof raw==='object'&&!Array.isArray(raw)&&raw.version===1,'Unsupported activity bank.');
 const title=bankText(raw.title,100,'Bank title');bankAssert(title,'Give the bank a title.');
 const level=bankText(raw.level,12,'Level');bankAssert(bankLevels.includes(level),'Choose a valid CEFR level.');
 const topic=bankText(raw.topic??'',100,'Topic'),book=bankText(raw.book??'',100,'Coursebook'),unit=bankText(raw.unit??'',60,'Unit');
 bankAssert(Array.isArray(raw.rows)&&raw.rows.length>=1&&raw.rows.length<=bankLimit,'Use 1–100 entries per bank.');
 const rows=raw.rows.map((row,i)=>{
  bankAssert(row&&typeof row==='object'&&!Array.isArray(row),'Invalid entry '+(i+1)+'.');
  const clean={};for(const key of bankFields)clean[key]=bankText(row[key]??'',bankFieldLimits[key],'Entry '+(i+1)+' '+key);
  bankAssert(clean.term,'Entry '+(i+1)+' needs a term or prompt.');
  if(clean.gap)bankAssert((clean.gap.match(/___/g)||[]).length===1&&!/____/.test(clean.gap),'Entry '+(i+1)+' must contain exactly one ___ gap.');
  if(clean.answers)bankAssert(clean.answers.split(';').every(v=>v.trim()),'Entry '+(i+1)+' has an empty alternative answer.');
  return clean;
 });
 const bank={version:1,title,level,topic,book,unit,rows};
 bankAssert(JSON.stringify(bank).length<=bankJSONLimit,'This bank is too large.');
 return bank;
}
function decodeBank(text){bankAssert(typeof text==='string'&&text.length<=bankJSONLimit,'Invalid activity bank data.');return normalizeBank(JSON.parse(text))}
function bankNorm(value){return String(value).normalize('NFKC').replace(/[‘’]/g,"'").trim().replace(/\s+/g,' ').toLocaleLowerCase('en')}
function bankAnswers(row){return (row.answers||row.term).split(';').map(v=>v.trim()).filter(Boolean)}
function bankAnswerCorrect(row,response){return bankAnswers(row).some(v=>bankNorm(v)===bankNorm(response))}
function bankEligible(bank,type){
 if(type==='wheel')return bank.rows.map((_,i)=>i);
 if(type==='gapfill')return bank.rows.map((r,i)=>r.gap?i:-1).filter(i=>i>=0);
 if(type==='sorting')return bank.rows.map((r,i)=>r.category?i:-1).filter(i=>i>=0);
 if(type==='flashcards')return bank.rows.map((r,i)=>r.meaning?i:-1).filter(i=>i>=0);
 const left=new Map(),right=new Map();
 for(const r of bank.rows){const t=bankNorm(r.term),m=bankNorm(r.meaning);if(m){left.set(t,(left.get(t)||0)+1);right.set(m,(right.get(m)||0)+1)}}
 return bank.rows.map((r,i)=>r.meaning&&left.get(bankNorm(r.term))===1&&right.get(bankNorm(r.meaning))===1?i:-1).filter(i=>i>=0);
}
function bankFormatError(bank,type){
 if(!bankActivityTypes.includes(type))return 'Unknown activity format.';
 const ids=bankEligible(bank,type);
 if(type==='matching'||type==='memory')return ids.length<2?'Use at least two unambiguous term–meaning pairs (no repeated terms or meanings).':'';
 if(type==='sorting'){
  const cats=new Set(ids.map(i=>bankNorm(bank.rows[i].category))),terms=new Map();
  for(const i of ids){const term=bankNorm(bank.rows[i].term),cat=bankNorm(bank.rows[i].category);if(terms.has(term)&&terms.get(term)!==cat)return 'A sorting term belongs to more than one category. Make the term more specific.';terms.set(term,cat)}
  return cats.size<2?'Use at least two different categories.':'';
 }
 return ids.length?'':type==='gapfill'?'Add a sentence containing ___ to at least one entry.':'Add at least one entry with a meaning.';
}
function parseBankTable(input){
 bankAssert(typeof input==='string'&&input.length<=200000,'Bank input exceeds the size limit.');
 const text=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();bankAssert(text,'Paste some activity entries.');
 // Detect delimiter outside quoted fields on the first non-empty record.
 let quote=false,counts={',':0,'\t':0,'|':0};
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quote&&text[i+1]==='"'){i++;continue}quote=!quote}else if(!quote){if(c==='\n')break;if(Object.hasOwn(counts,c))counts[c]++}}
 const separator=counts['\t']?'\t':counts['|']?'|':',';
 const records=[];let record=[],cell='',quoted=false,closed=false;
 function pushCell(){record.push(cell.trim());cell='';closed=false}
 function pushRecord(){pushCell();if(record.some(Boolean))records.push(record);record=[];bankAssert(records.length<=bankLimit+1,'Use at most 100 entries.')}
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c;continue}
  if(c===separator){pushCell();continue}
  if(c==='\n'){pushRecord();continue}
  if(c==='"'&&!cell.trim()&&!closed){cell='';quoted=true;continue}
  if(closed){bankAssert(/\s/.test(c),'Unexpected text after a quoted field.');continue}
  cell+=c;
 }
 bankAssert(!quoted,'A quoted field has not been closed.');pushRecord();
 if(records[0]&&bankNorm(records[0][0])==='term'&&records[0].slice(1).every((v,i)=>bankNorm(v)===bankFields[i+1]))records.shift();
 bankAssert(records.length>=1&&records.length<=bankLimit,'Use 1–100 entries.');
 return records.map((r,i)=>{bankAssert(r.length<=5,'Entry '+(i+1)+' has more than five columns. Quote fields containing the delimiter.');return Object.fromEntries(bankFields.map((k,j)=>[k,r[j]||'']))});
}
function bankTable(bank){return [bankFields,...bank.rows.map(r=>bankFields.map(k=>r[k]))].map(row=>row.map(v=>'"'+v.replace(/"/g,'""')+'"').join(',')).join('\n')}
function bankShuffle(items,random=Math.random){const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}return result}
function newBankRound(bank,type,random=Math.random){
 const error=bankFormatError(bank,type);bankAssert(!error,error);
 const eligible=bankEligible(bank,type);let ids=bankShuffle(eligible,random);
 if(type==='matching')ids=ids.slice(0,6);
 if(type==='memory')ids=ids.slice(0,6);
 if(type==='sorting'){
  // Ensure the selected round contains two distinct categories.
  const first=ids[0],other=ids.find(i=>bankNorm(bank.rows[i].category)!==bankNorm(bank.rows[first].category));
  ids=[first,other,...ids.filter(i=>i!==first&&i!==other)].slice(0,10);
 }
 if(type==='wheel')ids=ids.slice(0,12);
 const state={ids,cursor:0,revealed:false,reverse:false,done:[],chosen:-1,opened:[],response:'',checked:false,removed:[],winner:-1,placements:{}};
 if(type==='matching')state.right=bankShuffle(ids,random);
 if(type==='memory')state.cards=bankShuffle(ids.flatMap(i=>[i*2,i*2+1]),random);
 return state;
}
function readBankRound(bank,type,serialized){
 const error=bankFormatError(bank,type);bankAssert(!error,error);
 if(typeof serialized!=='string'||serialized.length>20000)return newBankRound(bank,type);
 try{
  const s=JSON.parse(serialized),eligible=bankEligible(bank,type),ints=(a,allowed,max)=>Array.isArray(a)&&a.length<=max&&new Set(a).size===a.length&&a.every(i=>Number.isInteger(i)&&allowed.includes(i));
  const cap=type==='matching'||type==='memory'?6:type==='sorting'?10:type==='wheel'?12:bankLimit;
  bankAssert(s&&ints(s.ids,eligible,cap)&&s.ids.length>=(['matching','memory','sorting'].includes(type)?2:1),'Invalid round');
  if(type==='sorting')bankAssert(new Set(s.ids.map(i=>bankNorm(bank.rows[i].category))).size>=2,'Invalid categories');
  if(type==='matching')bankAssert(ints(s.right,s.ids,s.ids.length)&&s.right.length===s.ids.length,'Invalid matching order');
  if(type==='memory'){const cards=s.ids.flatMap(i=>[i*2,i*2+1]);bankAssert(ints(s.cards,cards,cards.length)&&s.cards.length===cards.length,'Invalid card order')}
  const validIds=s.ids,validCards=type==='memory'?s.cards:[];
  const state={ids:[...s.ids],cursor:Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<s.ids.length?s.cursor:0,revealed:s.revealed===true,reverse:s.reverse===true,done:ints(s.done,validIds,validIds.length)?[...s.done]:[],chosen:validIds.includes(s.chosen)?s.chosen:-1,opened:ints(s.opened,validCards,2)?[...s.opened]:[],response:typeof s.response==='string'?s.response.slice(0,300):'',checked:s.checked===true,removed:ints(s.removed,validIds,validIds.length)?[...s.removed]:[],winner:validIds.includes(s.winner)?s.winner:-1,placements:{}};
  if(type==='matching')state.right=[...s.right];if(type==='memory')state.cards=[...s.cards];
  if(type==='sorting'&&s.placements&&typeof s.placements==='object'&&!Array.isArray(s.placements)){const cats=new Set(s.ids.map(i=>bankNorm(bank.rows[i].category)));for(const i of s.ids){const c=s.placements[i];if(typeof c==='string'&&cats.has(c))state.placements[i]=c}}
  return state;
 }catch{return newBankRound(bank,type)}
}
const originalBankSamples=[
 {version:1,title:'Everyday collocations',level:'A2',topic:'Everyday life',book:'',unit:'',rows:[
 {term:'make a decision',meaning:'choose what to do',category:'make',gap:'We need to ___ before Friday.'},
 {term:'take a break',meaning:'stop working for a short time',category:'take',gap:'Let’s ___ and have a cup of tea.'},
 {term:'do homework',meaning:'complete schoolwork at home',category:'do',gap:'I usually ___ after dinner.'},
 {term:'make a mistake',meaning:'do something incorrectly',category:'make',gap:'Don’t worry if you ___.'},
 {term:'take a photo',meaning:'use a camera to capture an image',category:'take',gap:'Can you ___ of our group?'},
 {term:'do your best',meaning:'try as hard as you can',category:'do',gap:'You don’t have to win; just ___.',answers:'do your best'}
 ]},
 {version:1,title:'Countable and uncountable nouns',level:'A2',topic:'Grammar',book:'',unit:'',rows:[
 {term:'information',meaning:'facts or details',category:'Uncountable',gap:'We need some ___ about the trip.'},
 {term:'apple',meaning:'a round fruit',category:'Countable',gap:'She ate an ___.'},
 {term:'advice',meaning:'a suggestion about what to do',category:'Uncountable',gap:'He gave me some useful ___.'},
 {term:'chair',meaning:'a seat for one person',category:'Countable',gap:'Please pull up a ___.'},
 {term:'money',meaning:'what you use to buy things',category:'Uncountable',gap:'How much ___ do we need?'},
 {term:'banana',meaning:'a long yellow fruit',category:'Countable',gap:'I bought a ___.'}
 ]},
 {version:1,title:'Irregular verb pairs',level:'A2',topic:'Past simple',book:'',unit:'',rows:[
 {term:'go',meaning:'went',category:'Past simple: vowel change',gap:'Yesterday we ___ to the park.',answers:'went'},
 {term:'eat',meaning:'ate',category:'Past simple: vowel change',gap:'She ___ lunch at home.',answers:'ate'},
 {term:'see',meaning:'saw',category:'Past simple: vowel change',gap:'I ___ a rainbow.',answers:'saw'},
 {term:'take',meaning:'took',category:'Past simple: vowel change',gap:'They ___ the bus.',answers:'took'},
 {term:'put',meaning:'put',category:'Past simple: unchanged',gap:'He ___ the book on the desk.',answers:'put'},
 {term:'cut',meaning:'cut',category:'Past simple: unchanged',gap:'She ___ the paper in half.',answers:'cut'}
 ]}
].map(normalizeBank);
