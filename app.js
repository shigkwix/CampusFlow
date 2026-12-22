(function () {
  'use strict';
  const C=window.CampusFlow, $=id=>document.getElementById(id), KEY='campusflow-v1';
  let state={events:[],tasks:[]};
  const status=(message)=>{$('status').textContent=message;};
  try {const saved=localStorage.getItem(KEY);if(saved)state=C.validState(JSON.parse(saved));} catch(e) {status('Impossible de lire la sauvegarde locale. Utilise Restaurer si tu as une copie.');}
  function save() {try {localStorage.setItem(KEY,JSON.stringify(state));return true;} catch(e){status('Le stockage local est indisponible. Télécharge une sauvegarde pour conserver tes changements.');return false;}}
  const uid=()=>globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const dateFmt=new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const timeFmt=new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit'});
  const shortDate=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'});
  const today=C.localDay();
  $('today-label').textContent=dateFmt.format(new Date()); $('day').value=today;
  $('task-form').elements.due.value=today;
  function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
  function empty(container,message){container.append(el('div',message,'empty'));}
  function action(text,label,onClick){const b=el('button',text);b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',onClick);return b;}
  function removeEvent(id){state.events=state.events.filter(e=>e.id!==id);save();render();}
  function render(){
    const now=Date.now(); const activeTasks=state.tasks.filter(t=>!t.done);
    $('metric-events').textContent=C.eventsOn(state.events,today).length;
    $('metric-tasks').textContent=activeTasks.filter(t=>t.due>=today).length;
    $('metric-late').textContent=activeTasks.filter(t=>t.due<today).length;
    const upcoming=C.conflicts(state.events.filter(e=>e.end>now));$('metric-conflicts').textContent=upcoming.length;
    const day=$('day').value||today, dayEvents=C.eventsOn(state.events,day);
    $('events').replaceChildren();
    if(!dayEvents.length)empty($('events'),'Aucun événement pour cette journée.');
    const interval=e=>e.allDay?'Toute la journée':`${C.localDay(new Date(e.start))===day?'':shortDate.format(e.start)+' '}${timeFmt.format(e.start)} – ${C.localDay(new Date(e.end))===day?'':shortDate.format(e.end)+' '}${timeFmt.format(e.end)}`;
    for(const e of dayEvents){const entry=el('div',undefined,'entry'), content=el('div'), actions=el('div',undefined,'actions');content.append(el('strong',e.title),el('small',interval(e)+(e.location?' · '+e.location:'')));actions.append(action('Retirer',`Retirer ${e.title}`,()=>removeEvent(e.id)));entry.append(content,actions);$('events').append(entry);}
    const overlapping=C.conflicts(dayEvents).filter(([a,b])=>Math.max(a.start,b.start)<new Date(`${day}T23:59:59.999`).getTime() && Math.min(a.end,b.end)>new Date(`${day}T00:00:00`).getTime());
    $('conflicts').hidden=!overlapping.length;$('conflicts').textContent=overlapping.length?`Chevauchements horaires :\n${overlapping.map(([a,b])=>`${a.title} / ${b.title}`).join('\n')}`:'';
    $('tasks').replaceChildren(); const filter=$('filter').value;
    const tasks=state.tasks.filter(t=>filter==='all'||(filter==='done'?t.done:!t.done)).sort((a,b)=>a.due.localeCompare(b.due)||a.title.localeCompare(b.title));
    if(!tasks.length)empty($('tasks'),'Aucune échéance dans cette vue.');
    for(const t of tasks){const entry=el('div',undefined,'entry'+(t.done?' done':'')), content=el('div'), actions=el('div',undefined,'actions');const label=`${t.subject?t.subject+' · ':''}${shortDate.format(new Date(`${t.due}T12:00:00`))}${!t.done&&t.due<today?' · En retard':''}`;content.append(el('strong',t.title),el('small',label,!t.done&&t.due<today?'late':''));actions.append(action(t.done?'Rouvrir':'Terminer',`${t.done?'Rouvrir':'Terminer'} ${t.title}`,()=>{t.done=!t.done;save();render();}),action('×',`Supprimer ${t.title}`,()=>{state.tasks=state.tasks.filter(x=>x.id!==t.id);save();render();}));entry.append(content,actions);$('tasks').append(entry);}
  }
  function shiftDay(n){const date=new Date(`${$('day').value||today}T12:00:00`);date.setDate(date.getDate()+n);$('day').value=C.localDay(date);render();}
  $('prev').addEventListener('click',()=>shiftDay(-1));$('next').addEventListener('click',()=>shiftDay(1));$('day').addEventListener('change',render);$('filter').addEventListener('change',render);
  function syncCalendarInputs(){const d=$('day').value||today;$('event-form').elements.start.value=`${d}T09:00`;$('event-form').elements.end.value=`${d}T10:00`;}
  $('day').addEventListener('change',syncCalendarInputs);$('prev').addEventListener('click',syncCalendarInputs);$('next').addEventListener('click',syncCalendarInputs);syncCalendarInputs();
  $('task-form').addEventListener('submit',e=>{e.preventDefault();const f=e.currentTarget.elements,title=f.title.value.trim();if(!title){status('Saisis un titre.');return;}state.tasks.push({id:uid(),title,subject:f.subject.value.trim(),due:f.due.value,done:false});if(save())status('Échéance ajoutée.');e.currentTarget.reset();f.due.value=today;render();});
  $('event-form').addEventListener('submit',e=>{e.preventDefault();const f=e.currentTarget.elements,title=f.title.value.trim(),start=new Date(f.start.value).getTime(),end=new Date(f.end.value).getTime();if(!title||!Number.isFinite(start)||!Number.isFinite(end)||end<=start){status('Vérifie le titre et les horaires : la fin doit être après le début.');return;}state.events=C.mergeEvents(state.events,[{id:uid(),title,location:f.location.value.trim(),start,end,allDay:false}]);$('day').value=C.localDay(new Date(start));if(save())status('Événement ajouté.');e.currentTarget.reset();syncCalendarInputs();render();});
  $('ics-file').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>5_000_000)throw new Error('Fichier trop volumineux (5 Mo maximum).');const result=C.parseICS(await file.text());state.events=C.mergeEvents(state.events,result.events);if(save())status(`${result.events.length} événement(s) lu(s). Les doublons identiques ont été fusionnés.${result.warnings.length?'\n'+result.warnings.join('\n'):''}`);if(result.events.length){const upcoming=result.events.find(x=>x.end>=Date.now())||result.events[0];$('day').value=C.localDay(new Date(upcoming.start));syncCalendarInputs();}render();}catch(err){status(`Import interrompu : ${err.message}`);}finally{e.target.value='';}});
  $('export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=`campusflow-${C.localDay()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);status('Sauvegarde préparée.');});
  $('restore').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>10_000_000)throw new Error('Fichier trop volumineux (10 Mo maximum).');const restored=C.validState(JSON.parse(await file.text()));if(!confirm('Fusionner cette sauvegarde avec tes données actuelles ? Les éléments de même identifiant seront remplacés.'))return;state={events:C.mergeEvents(state.events,restored.events),tasks:[...new Map([...state.tasks,...restored.tasks].map(t=>[t.id,t])).values()]};if(save())status('Sauvegarde restaurée.');render();}catch(err){status(`Restauration impossible : ${err.message}`);}finally{e.target.value='';}});
  render();
})();
