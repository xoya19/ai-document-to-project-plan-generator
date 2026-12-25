import {analyzeRules,analyzeWithAI,comparePlans,toCSV,sampleOriginal,sampleRevised} from './core.mjs';
const $=id=>document.getElementById(id);
const state={original:null,revised:null,changes:[],tab:'tasks',version:'revised',files:{}};
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const status=(msg,error=false)=>{$('status').textContent=msg;$('status').className=error?'error':'';};
const current=()=>state.version==='original'?state.original:(state.revised??state.original);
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
  if(demo){original=sampleOriginal;revised=sampleRevised;document.querySelector('input[value=local]').checked=true;$('aiSettings').hidden=true;}
  else{
   if(!state.files.original)throw Error('Please select an original PDF, or try the samples.');
   if(ai&&(!$('consent').checked||!$('apiKey').value.trim()))throw Error('Enter your API key and confirm the data-sharing notice.');
   const {readPDF}=await import('./pdf.mjs');
   original=await readPDF(state.files.original);revised=state.files.revision?await readPDF(state.files.revision):null;
  }
  let first,second;
  if(ai){status('Requesting AI analysis with your own API key…');first=await analyzeWithAI(original.pages,original.name,$('apiKey').value);second=revised?await analyzeWithAI(revised.pages,revised.name,$('apiKey').value):null;}
  else{first=analyzeRules(original.pages,original.name);second=revised?analyzeRules(revised.pages,revised.name):null;}
  state.original=first;state.revised=second;state.changes=second?comparePlans(first,second):[];state.tab='tasks';state.version=second?'revised':'original';
  $('inputs').open=false;$('inputSummary').textContent=original.name+(revised?' · '+revised.name:'');
  render();status('✓ Plan generated successfully.');$('resultSubtitle').scrollIntoView({behavior:'smooth',block:'nearest'});
 }catch(e){status(e.message||'Could not analyze the document.',true);$('inputs').open=true;}
 finally{busy(false);if(ai)$('apiKey').value='';}
}
$('analyze').onclick=()=>run(false);$('demo').onclick=()=>run(true);
$('reset').onclick=()=>{state.files={};state.original=null;state.revised=null;state.changes=[];state.tab='tasks';state.version='revised';$('original').value='';$('revision').value='';$('originalLabel').textContent='Upload original brief';$('revisionLabel').textContent='Add revised brief';$('apiKey').value='';$('consent').checked=false;$('empty').hidden=false;$('results').hidden=true;$('resultSubtitle').textContent='Your organized tasks and evidence will appear here.';$('inputSummary').textContent='Upload a brief to get started';$('inputs').open=true;status('');};
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{state.tab=b.dataset.tab;renderView();});
$('planVersion').onchange=e=>{state.version=e.target.value;render();};
function evidence(t,label='Source'){if(!t?.source)return el('p','No source reference.','muted');const d=el('div',undefined,'evidence');d.append(el('strong',label+' · page '+t.source.page),el('span','“'+t.source.quote+'”'));return d;}
function toggleButton(label,detail){const b=el('button',label+' ▾','source-btn');b.type='button';b.setAttribute('aria-expanded','false');b.onclick=()=>{const open=detail.hidden;detail.hidden=!open;b.setAttribute('aria-expanded',String(open));b.textContent=label+(open?' ▴':' ▾');};return b;}
function table(headers){const wrap=el('div',undefined,'table-wrap'),t=el('table',undefined,'plan-table'),head=el('thead'),r=el('tr'),body=el('tbody');headers.forEach(h=>r.append(el('th',h)));head.append(r);t.append(head,body);wrap.append(t);return {wrap,body};}
function cell(row,content,cls){const c=el('td',undefined,cls);if(typeof content==='string')c.textContent=content;else if(content)c.append(content);row.append(c);return c;}
function detailRow(colspan){const row=el('tr',undefined,'detail-row'),c=el('td');c.colSpan=colspan;row.hidden=true;row.append(c);return {row,c};}
function renderTasks(p,v){if(!p.tasks.length){v.append(el('p','No verified requirements found. See Notes.','note'));return;}
 const {wrap,body}=table(['Task','Owner','Deadline','Evidence']);
 for(const t of p.tasks){const r=el('tr',undefined,'item-row'),title=el('div',undefined,'task-title');title.append(el('span',t.id,'task-id'),document.createTextNode(t.task));if(t.kind==='recommendation')title.append(el('span',' Suggested','muted'));cell(r,title);cell(r,t.owner?el('span',t.owner,'owner'):el('span','Unassigned','missing'));cell(r,t.deadline?el('span',t.deadline,'deadline'):el('span','Not specified','missing'));const detail=detailRow(4);detail.c.append(evidence(t));if(t.dependencies?.length){const pills=el('div',undefined,'pills');pills.append(el('span','Depends on '+t.dependencies.join(', ')));detail.c.append(pills);}cell(r,toggleButton('Page '+(t.source?.page??'?'),detail.row));body.append(r,detail.row);}
 v.append(wrap);
}
function renderChanges(v){if(!state.revised){v.append(el('div','Upload a revised brief to compare original and revised scope.','note'));return;}if(!state.changes.length){v.append(el('div','No differences detected by the matching logic. Review both sources.','note'));return;}
 const {wrap,body}=table(['Requirement','Change','Details','Evidence']);for(const c of state.changes){const r=el('tr',undefined,'item-row');cell(r,c.after?.task??c.before?.task,'task-title');cell(r,el('span',c.type.startsWith('Added')?'Added':c.type.startsWith('Removed')?'Removed':'Changed','change-type'+(c.type.startsWith('Added')?' added':'')));cell(r,c.details);const detail=detailRow(4);if(c.before)detail.c.append(evidence(c.before,'Original'));if(c.after)detail.c.append(evidence(c.after,'Revised'));cell(r,toggleButton('View sources',detail.row));body.append(r,detail.row);}v.append(wrap);
}
function renderQuestions(p,v){if(!p.questions.length){v.append(el('p','No clarification questions found.','note'));return;}const list=el('div',undefined,'question-list');p.questions.forEach((q,i)=>{const row=el('div',undefined,'question');row.append(el('span',String(i+1).padStart(2,'0'),'qnum'),el('span',q.question));if(q.source){const d=evidence(q);d.hidden=true;row.append(toggleButton('Page '+q.source.page,d),d);}list.append(row);});v.append(list);}
function render(){const p=current();$('empty').hidden=true;$('results').hidden=false;$('versionChoice').hidden=!state.revised;$('planVersion').value=state.version;$('resultSubtitle').textContent=p.fileName+' · '+p.pages+' page'+(p.pages===1?'':'s')+' · '+p.mode;const m=$('metrics');m.replaceChildren();for(const [num,desc] of [[p.tasks.length,'Tasks identified'],[p.questions.length,'Clarifications'],[state.changes.length,'Revision flags']]){const c=el('div',undefined,'metric');c.append(el('strong',String(num)),el('small',desc));m.append(c);}renderView();}
function renderView(){const p=current();if(!p)return;const v=$('view');v.replaceChildren();document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===state.tab)));
 if(state.tab==='tasks')renderTasks(p,v);
 if(state.tab==='questions')renderQuestions(p,v);
 if(state.tab==='changes')renderChanges(v);
 if(state.tab==='notes'){const notes=[...new Set([...(state.revised?state.original.notes:[]),...p.notes])];if(!notes.length)v.append(el('div','Review AI-assisted output against cited pages before use.','note'));else notes.forEach(n=>v.append(el('div',n,'note')));}
}
function download(name,data,type){const blob=new Blob([data],{type});const u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);document.querySelector('.export-menu').open=false;}
$('exportCSV').onclick=()=>download('project-plan.csv',toCSV(current()),'text/csv;charset=utf-8');
$('exportJSON').onclick=()=>download('project-plan.json',JSON.stringify({original:state.original,revised:state.revised,changes:state.changes},null,2),'application/json');
$('exportMD').onclick=()=>{const p=current();const lines=['# Project plan',p.fileName,'Analysis: '+p.mode,'','## Tasks',...p.tasks.flatMap(t=>['- [ ] '+t.task+' | '+(t.owner??'Owner unknown')+' | '+(t.deadline??'Due date unknown'),'  - Source page '+t.source.page+': '+t.source.quote]),'','## Clarifications',...p.questions.map(q=>'- '+q.question),'','## Revision flags',...state.changes.map(c=>'- '+c.type+': '+(c.after?.task??c.before?.task)+' — '+c.details),'','## Review notes',...p.notes.map(n=>'- '+n)];download('project-plan.md',lines.join('\n'),'text/markdown');};
