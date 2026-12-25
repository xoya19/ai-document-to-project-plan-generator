import {analyzeRules,analyzeWithAI,comparePlans,toCSV,sampleOriginal,sampleRevised} from './core.mjs';
const $=id=>document.getElementById(id);
const state={original:null,revised:null,changes:[],tab:'tasks',files:{}};
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const status=(msg,error=false)=>{$('status').textContent=msg;$('status').className=error?'error':'';};
const current=()=>state.revised??state.original;
const busy=v=>{for(const id of ['analyze','demo','reset'])$(id).disabled=v;};
function setFile(key,file){if(!file)return;state.files[key]=file;$(key==='original'?'originalLabel':'revisionLabel').textContent=file.name;status('');}
for(const [key,drop] of [['original','dropOriginal'],['revision','dropRevised']]){
 $(key).addEventListener('change',e=>setFile(key,e.target.files[0]));
 $(drop).addEventListener('dragover',e=>{e.preventDefault();$(drop).classList.add('drag');});
 $(drop).addEventListener('dragleave',()=>$(drop).classList.remove('drag'));
 $(drop).addEventListener('drop',e=>{e.preventDefault();$(drop).classList.remove('drag');setFile(key,e.dataTransfer.files[0]);});
}
document.querySelectorAll('input[name=mode]').forEach(x=>x.addEventListener('change',()=>{$('aiSettings').hidden=document.querySelector('input[name=mode]:checked').value!=='ai';}));
async function run(demo=false){
 busy(true);status('Reading documents and preparing the plan…');
 const ai=!demo&&document.querySelector('input[name=mode]:checked').value==='ai';
 try{
  let original,revised;
  if(demo){original=sampleOriginal;revised=sampleRevised;}
  else{
   if(!state.files.original)throw Error('Please select an original PDF, or try the samples.');
   if(ai&&(!$('consent').checked||!$('apiKey').value.trim()))throw Error('Enter your API key and confirm the data-sharing notice.');
   const {readPDF}=await import('./pdf.mjs');
   original=await readPDF(state.files.original);revised=state.files.revision?await readPDF(state.files.revision):null;
  }
  let first,second;
  if(ai){status('Requesting AI analysis with your own API key…');first=await analyzeWithAI(original.pages,original.name,$('apiKey').value);second=revised?await analyzeWithAI(revised.pages,revised.name,$('apiKey').value):null;}
  else{first=analyzeRules(original.pages,original.name);second=revised?analyzeRules(revised.pages,revised.name):null;}
  state.original=first;state.revised=second;state.changes=second?comparePlans(first,second):[];state.tab='tasks';
  render();status('Plan ready. Review source evidence before export.');
 }catch(e){status(e.message||'Could not analyze the document.',true);}
 finally{busy(false);if(ai)$('apiKey').value='';}
}
$('analyze').onclick=()=>run(false);$('demo').onclick=()=>run(true);
$('reset').onclick=()=>{state.files={};state.original=null;state.revised=null;state.changes=[];state.tab='tasks';$('original').value='';$('revision').value='';$('originalLabel').textContent='Choose original brief';$('revisionLabel').textContent='Add revised brief (optional)';$('apiKey').value='';$('consent').checked=false;$('empty').hidden=false;$('results').hidden=true;$('resultSubtitle').textContent='Review and export evidence-backed requirements.';status('');};
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{state.tab=b.dataset.tab;renderView();});
function evidence(t){if(!t?.source)return el('p','No source reference.','tag');const d=el('div',undefined,'evidence');d.append(el('strong','Source · page '+t.source.page),el('span','“'+t.source.quote+'”'));return d;}
function taskCard(t){const d=el('article',undefined,'task');const h=el('h3');h.append(el('span',t.id+' ','tid'),document.createTextNode(t.task));d.append(h);for(const [k,v] of [['Owner',t.owner],['Due',t.deadline],['Dependencies',t.dependencies?.join(', ')]])d.append(el('span',k+': '+(v||'Unspecified'),'tag'+(!v&&k!=='Dependencies'?' review':'')));d.append(el('span',t.kind,'tag'),evidence(t));return d;}
function render(){const p=current();$('empty').hidden=true;$('results').hidden=false;$('resultSubtitle').textContent=p.fileName+' · '+p.pages+' page(s) · '+p.mode+(state.revised?' · revised plan':'');const m=$('metrics');m.replaceChildren();for(const [num,desc] of [[p.tasks.length,'Tasks'],[p.questions.length,'Clarifications'],[state.changes.length,'Revision flags']]){const c=el('div',undefined,'metric');c.append(el('strong',String(num)),el('small',desc));m.append(c);}renderView();}
function renderView(){const p=current();if(!p)return;const v=$('view');v.replaceChildren();document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===state.tab)));
 if(state.tab==='tasks'){if(!p.tasks.length)v.append(el('p','No verified requirements found. See Notes.','note'));p.tasks.forEach(t=>v.append(taskCard(t)));}
 if(state.tab==='questions'){if(!p.questions.length)v.append(el('p','No clarification questions found.','note'));for(const q of p.questions){const d=el('div',q.question,'question');if(q.source)d.append(evidence(q));v.append(d);}}
 if(state.tab==='changes'){if(!state.revised)v.append(el('div','Upload a revised brief to compare original and revised scope.','note'));else if(!state.changes.length)v.append(el('div','No differences detected by the matching logic. Review both sources.','note'));else for(const c of state.changes){const d=el('article',undefined,'change');d.append(el('span',c.type,'kind'),el('h3',c.after?.task??c.before?.task),el('p',c.details));if(c.before){d.append(el('strong','Original'),evidence(c.before));}if(c.after){d.append(el('strong','Revised'),evidence(c.after));}v.append(d);}}
 if(state.tab==='notes'){for(const n of [...(state.revised?state.original.notes:[]),...p.notes])v.append(el('div',n,'note'));if(!p.notes.length)v.append(el('div','Review AI-assisted output against cited pages before use.','note')); }
}
function download(name,data,type){const blob=new Blob([data],{type});const u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('exportCSV').onclick=()=>download('project-plan.csv',toCSV(current()),'text/csv;charset=utf-8');
$('exportJSON').onclick=()=>download('project-plan.json',JSON.stringify({original:state.original,revised:state.revised,changes:state.changes},null,2),'application/json');
$('exportMD').onclick=()=>{const p=current();const lines=['# Project plan',p.fileName,'Analysis: '+p.mode,'','## Tasks',...p.tasks.flatMap(t=>['- [ ] '+t.task+' | '+(t.owner??'Owner unknown')+' | '+(t.deadline??'Due date unknown'),'  - Source page '+t.source.page+': '+t.source.quote]),'','## Clarifications',...p.questions.map(q=>'- '+q.question),'','## Revision flags',...state.changes.map(c=>'- '+c.type+': '+(c.after?.task??c.before?.task)+' — '+c.details),'','## Review notes',...p.notes.map(n=>'- '+n)];download('project-plan.md',lines.join('\n'),'text/markdown');};
