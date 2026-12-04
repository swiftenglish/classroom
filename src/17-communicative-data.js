// Communicative ELT: portable content and round state.
const communicativeTypes=['taboo','roleplay','picturetalk','infogap','storytelling','ranking'];
const communicativeDefs={taboo:['Taboo','T',660,480],roleplay:['Role-play','↔',720,500],picturetalk:['Picture description','▧',780,620],infogap:['Information gap','A/B',720,500],storytelling:['Storytelling','✦',740,520],ranking:['Ranking task','≡',740,550]};
const communicativeDescriptions={taboo:'Describe a secret word without forbidden words',roleplay:'Paired roles with a shared scenario',picturetalk:'Describe an image using guided questions',infogap:'Exchange missing information with a partner',storytelling:'Combine random story elements',ranking:'Discuss, prioritise and justify decisions'};
Object.assign(defs,communicativeDefs);specialTypes.push(...communicativeTypes);
const commSamples={
  "taboo": {
    "title": "Explain the word",
    "level": "B1",
    "task": "Describe the secret word without saying it or the forbidden words. Your team guesses.",
    "language": [
      "It is a kind of…",
      "You use it to…",
      "It is similar to…"
    ],
    "seconds": 60,
    "cards": [
      {
        "term": "library",
        "forbidden": "books;read;borrow"
      },
      {
        "term": "airport",
        "forbidden": "plane;flight;travel"
      },
      {
        "term": "umbrella",
        "forbidden": "rain;wet;weather"
      },
      {
        "term": "refrigerator",
        "forbidden": "cold;food;kitchen"
      },
      {
        "term": "bicycle",
        "forbidden": "ride;wheel;pedal"
      },
      {
        "term": "cinema",
        "forbidden": "film;movie;watch"
      }
    ]
  },
  "roleplay": {
    "title": "A weekend in the city",
    "level": "B1",
    "task": "Plan a Saturday together. Agree on two activities and a meeting time.",
    "language": [
      "How about…?",
      "I would rather…",
      "Could we meet at…?"
    ],
    "seconds": 180,
    "roleA": "You want to visit a museum in the morning. You have a budget of €20. You must be home by 18:00. Find out what your partner wants to do.",
    "roleB": "You would prefer an outdoor activity. You can spend €15. You are only free after 11:00. Negotiate a plan with your partner.",
    "key": "Many plans are possible. Check that the agreed activities, budget and timing work for both partners."
  },
  "picturetalk": {
    "title": "A day in the park",
    "level": "A2",
    "task": "Describe what is happening. Use the present continuous and phrases for position.",
    "language": [
      "In the foreground…",
      "On the left…",
      "They are …ing."
    ],
    "seconds": 90,
    "questions": [
      "What can you see in the park?",
      "What are the people doing?",
      "What is the weather like?",
      "What might happen next?"
    ]
  },
  "infogap": {
    "title": "Find the right train",
    "level": "A2",
    "task": "Ask your partner for the missing information. Find the train that arrives before 11:00 and costs less than €20.",
    "language": [
      "What time does it leave?",
      "How much is a ticket?",
      "When does it arrive?"
    ],
    "seconds": 180,
    "roleA": "Train 1: departs 08:15; arrives ?; costs €18.\nTrain 2: departs ?; arrives 10:50; costs ?.\nTrain 3: departs 09:00; arrives ?; costs €22.\nAsk your partner for the missing details.",
    "roleB": "Train 1: departs ?; arrives 10:10; costs ?.\nTrain 2: departs 08:45; arrives ?; costs €24.\nTrain 3: departs ?; arrives 11:20; costs ?.\nAsk your partner for the missing details.",
    "key": "Train 1: 08:15–10:10, €18. It is the only train arriving before 11:00 and costing less than €20.\nTrain 2: 08:45–10:50, €24.\nTrain 3: 09:00–11:20, €22."
  },
  "storytelling": {
    "title": "Create a story",
    "level": "B1",
    "task": "Use all four prompts to tell a short story. Include a beginning, a problem and an ending.",
    "language": [
      "At first…",
      "Suddenly…",
      "In the end…"
    ],
    "seconds": 120,
    "pools": [
      [
        "a curious teenager",
        "a retired detective",
        "a lost tourist",
        "a brave baker"
      ],
      [
        "an empty station",
        "a mountain village",
        "a busy market",
        "a quiet library"
      ],
      [
        "a mysterious key",
        "an old photograph",
        "a broken watch",
        "a sealed envelope"
      ],
      [
        "the lights go out",
        "someone disappears",
        "a storm begins",
        "a stranger asks for help"
      ]
    ]
  },
  "ranking": {
    "title": "Choose the best school trip",
    "level": "B1",
    "task": "Rank these school trip ideas from most to least suitable. Agree on your top choice and justify it.",
    "language": [
      "I think … should come first.",
      "Compared with…",
      "We agree that…"
    ],
    "seconds": 180,
    "options": [
      "Science museum",
      "Nature reserve",
      "Theatre workshop",
      "Sports centre",
      "Historical walking tour",
      "Art gallery"
    ]
  }
};

function commList(values,min,max,limit,label){
 bankAssert(Array.isArray(values)&&values.length>=min&&values.length<=max,label+' requires '+min+'–'+max+' entries.');
 const list=values.map(x=>bankText(x,limit,label));bankAssert(list.every(Boolean),label+' cannot contain empty entries.');
 bankAssert(new Set(list.map(bankNorm)).size===list.length,label+' cannot contain duplicates.');return list
}
function commNormalize(type,raw){
 bankAssert(communicativeTypes.includes(type)&&raw&&typeof raw==='object'&&!Array.isArray(raw)&&raw.version===1,'Unsupported speaking activity.');
 const title=bankText(raw.title,100,'Title'),level=bankText(raw.level,12,'Level'),task=bankText(raw.task,1200,'Shared task');
 bankAssert(title&&task,'Enter a title and shared task.');bankAssert(bankLevels.includes(level),'Choose a valid CEFR level.');
 bankAssert(Number.isInteger(raw.seconds)&&raw.seconds>=15&&raw.seconds<=1800,'Use 15–1,800 seconds.');
 const out={version:1,title,level,task,language:commList(raw.language||[],0,12,240,'Useful language'),seconds:raw.seconds};
 if(type==='taboo'){
  bankAssert(Array.isArray(raw.cards)&&raw.cards.length>=1&&raw.cards.length<=100,'Use 1–100 Taboo cards.');
  out.cards=raw.cards.map(c=>{bankAssert(c&&typeof c==='object','Invalid Taboo card.');const term=bankText(c.term,180,'Target word'),forbidden=bankText(c.forbidden??'',400,'Forbidden words');bankAssert(term,'Each card needs a target word.');return {term,forbidden:forbidden?commList(forbidden.split(';'),1,12,60,'Forbidden words').join(';'):''}});
  bankAssert(new Set(out.cards.map(c=>bankNorm(c.term))).size===out.cards.length,'Target words must be unique.');
 }
 if(type==='roleplay'||type==='infogap'){out.roleA=bankText(raw.roleA,4000,'Role A');out.roleB=bankText(raw.roleB,4000,'Role B');out.key=bankText(raw.key??'',4000,'Teacher notes / answer key');bankAssert(out.roleA&&out.roleB,'Both private roles need content.')}
 if(type==='picturetalk')out.questions=commList(raw.questions,1,12,300,'Guiding questions');
 if(type==='storytelling'){bankAssert(Array.isArray(raw.pools)&&raw.pools.length===4,'Provide four story categories.');out.pools=raw.pools.map((p,i)=>commList(p,1,30,240,['Characters','Settings','Objects','Events'][i]))}
 if(type==='ranking')out.options=commList(raw.options,2,12,240,'Ranking options');
 bankAssert(JSON.stringify(out).length<=120000,'Speaking activity is too large.');return out
}
function commDecode(type,text){bankAssert(typeof text==='string'&&text.length<=120000,'Invalid speaking activity data.');return commNormalize(type,JSON.parse(text))}
function commNewState(type,config,random=Math.random){
 const state={remaining:config.seconds,team:0,scores:[0,0],cursor:0,order:[],story:[],revealed:false};
 if(type==='taboo')state.order=bankShuffle(config.cards.map((_,i)=>i),random);
 if(type==='ranking')state.order=config.options.map((_,i)=>i);
 if(type==='storytelling')state.story=config.pools.map(p=>Math.floor(random()*p.length));
 return state
}
function commReadState(type,config,text){
 const fallback=commNewState(type,config);if(typeof text!=='string'||text.length>8000)return fallback;
 try{
  const s=JSON.parse(text);if(!s||typeof s!=='object')return fallback;
  const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  const perm=(a,n)=>Array.isArray(a)&&a.length===n&&new Set(a).size===n&&a.every(i=>integer(i,0,n-1));
  fallback.remaining=integer(s.remaining,0,config.seconds)?s.remaining:config.seconds;
  if(type==='taboo'){
   if(perm(s.order,config.cards.length))fallback.order=[...s.order];
   fallback.cursor=integer(s.cursor,0,config.cards.length-1)?s.cursor:0;
   fallback.team=s.team===1?1:0;
   if(Array.isArray(s.scores)&&s.scores.length===2&&s.scores.every(n=>integer(n,0,9999)))fallback.scores=[...s.scores];
   fallback.revealed=s.revealed===true;
  }
  if(type==='ranking'&&perm(s.order,config.options.length))fallback.order=[...s.order];
  if(type==='storytelling'&&Array.isArray(s.story)&&s.story.length===4&&s.story.every((n,i)=>integer(n,0,config.pools[i].length-1)))fallback.story=[...s.story];
  return fallback
 }catch{return fallback}
}
function commMoveRank(order,index,delta){
 const next=[...order],target=index+delta;if(!Number.isInteger(index)||![-1,1].includes(delta)||index<0||index>=next.length||target<0||target>=next.length)return next;
 [next[index],next[target]]=[next[target],next[index]];return next
}
function commAdvanceTaboo(state,config,correct,random=Math.random){
 if(correct)state.scores[state.team]=Math.min(9999,state.scores[state.team]+1);
 if(state.cursor+1<state.order.length)state.cursor++;else{const last=state.order[state.cursor];state.order=bankShuffle(config.cards.map((_,i)=>i),random);if(state.order.length>1&&state.order[0]===last)[state.order[0],state.order[1]]=[state.order[1],state.order[0]];state.cursor=0}
 state.revealed=false;return state
}
function commDefault(type){return {commJSON:JSON.stringify(commNormalize(type,{version:1,...commSamples[type]})),commState:'',...(type==='picturetalk'?{src:'',alt:''}:{})}}
function validateCommunicativeWidget(type,d){
 const config=commDecode(type,d.commJSON);bankAssert(d.commState===undefined||typeof d.commState==='string'&&d.commState.length<=8000,'Invalid speaking activity progress.');
 if(type==='picturetalk')bankAssert(safeImage(d.src||'')&&(!('alt'in d)||typeof d.alt==='string'&&d.alt.length<=500),'Invalid speaking picture.');
 d.commJSON=JSON.stringify(config);d.commState=JSON.stringify(commReadState(type,config,d.commState));
}
