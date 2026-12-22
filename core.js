(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CampusFlow = api;
})(globalThis, function () {
  'use strict';
  function localDay(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  }
  function unescapeText(value) {
    return value.replace(/\\([nN,;\\])/g, (_, c) => /n/i.test(c) ? '\n' : c);
  }
  function parseDate(value, params = {}) {
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(value);
    if (!m) throw new Error('Date iCalendar non reconnue');
    const [,y,mo,d,h='00',mi='00',s='00',z] = m;
    const parts = [y,mo,d,h,mi,s].map(Number);
    const [year, month, day, hour, minute, second] = parts;
    const utc = Date.UTC(year,month-1,day,hour,minute,second);
    const validated = new Date(utc);
    if (validated.getUTCFullYear()!==year || validated.getUTCMonth()!==month-1 || validated.getUTCDate()!==day || hour>23 || minute>59 || second>59) throw new Error('Date invalide');
    if (z) return utc;
    if (!params.TZID || !m[4]) return new Date(year,month-1,day,hour,minute,second).getTime();
    const fmt = new Intl.DateTimeFormat('en-GB',{timeZone:params.TZID,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    function zoneAsUTC(t) {
      const p=Object.fromEntries(fmt.formatToParts(t).filter(x=>x.type!=='literal').map(x=>[x.type,Number(x.value)]));
      return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
    }
    let instant=utc;
    for(let i=0;i<4;i++) { const delta=utc-zoneAsUTC(instant); if(!delta) return instant; instant+=delta; }
    if(zoneAsUTC(instant)!==utc) throw new Error('Heure locale inexistante');
    return instant;
  }
  function parseICS(input) {
    if(typeof input!=='string' || input.length>5_000_000) throw new Error('Fichier trop volumineux');
    const lines=input.replace(/^\uFEFF/,'').replace(/\r?\n[ \t]/g,'').split(/\r?\n/);
    if(!lines.some(l=>l.trim().toUpperCase()==='BEGIN:VCALENDAR')) throw new Error('Ce fichier ne contient pas de calendrier iCalendar.');
    const warnings=[], events=[];
    let item=null, nested=0;
    for(const line of lines) {
      if(line.toUpperCase()==='BEGIN:VEVENT') { item={}; nested=0; continue; }
      if(!item) continue;
      if(line.toUpperCase()==='END:VEVENT') {
        try {
          if(item.STATUS?.value==='CANCELLED') { item=null; continue; }
          if(!item.DTSTART) throw new Error('Date de début absente');
          const start=parseDate(item.DTSTART.value,item.DTSTART.params);
          const allDay=!item.DTSTART.value.includes('T');
          const nextDay=new Date(start); nextDay.setDate(nextDay.getDate()+1);
          let end=item.DTEND ? parseDate(item.DTEND.value,item.DTEND.params) : allDay ? nextDay.getTime() : start;
          if(item.DURATION && !item.DTEND) warnings.push('Une durée DURATION non prise en charge : vérifier la fin de cet événement.');
          if(end<start) throw new Error('Fin antérieure au début');
          if(item.RRULE || item.RDATE || item.EXDATE || item['RECURRENCE-ID']) warnings.push('Récurrence détectée : seules les occurrences explicitement présentes sont importées.');
          const title=unescapeText(item.SUMMARY?.value || 'Événement sans titre');
          const location=unescapeText(item.LOCATION?.value || '');
          const uid=item.UID?.value || `${title}|${location}`;
          events.push({id:`ics:${uid}:${start}`,title,location,start,end,allDay});
        } catch(e) { warnings.push(`Événement ignoré : ${e.message}`); }
        item=null; continue;
      }
      if(/^BEGIN:/i.test(line)){nested++;continue;}
      if(/^END:/i.test(line)){nested=Math.max(0,nested-1);continue;}
      if(nested) continue;
      const colon=line.indexOf(':'); if(colon<0) continue;
      const [key,...rawParams]=line.slice(0,colon).split(';');
      const params={};
      for(const field of rawParams){const i=field.indexOf('=');if(i>0) params[field.slice(0,i).toUpperCase()]=field.slice(i+1).replace(/^"|"$/g,'');}
      item[key.toUpperCase()]={value:line.slice(colon+1),params};
    }
    if(item) warnings.push('Un événement incomplet a été ignoré.');
    return {events:mergeEvents([],events),warnings:[...new Set(warnings)]};
  }
  function mergeEvents(existing, incoming) {
    return [...new Map([...existing,...incoming].map(e=>[e.id,e])).values()].sort((a,b)=>a.start-b.start);
  }
  function conflicts(events) {
    const sorted=events.filter(e=>!e.allDay && e.end>e.start).slice().sort((a,b)=>a.start-b.start), pairs=[];
    let active=[];
    for(const e of sorted) { active=active.filter(a=>a.end>e.start); for(const a of active) pairs.push([a,e]); active.push(e); }
    return pairs;
  }
  function eventsOn(events, day) {
    const start=new Date(`${day}T00:00:00`), end=new Date(start); end.setDate(end.getDate()+1);
    return events.filter(e=>e.start<end.getTime() && (e.end>start.getTime() || e.start>=start.getTime()));
  }
  function validState(data) {
    if(!data || !Array.isArray(data.tasks) || !Array.isArray(data.events)) throw new Error('Sauvegarde invalide');
    function validDay(d){if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;try{parseDate(d.replace(/-/g,''));return true;}catch{return false;}}
    const tasks=data.tasks.filter(t=>t && typeof t.id==='string' && typeof t.title==='string' && typeof t.done==='boolean' && validDay(t.due) && typeof t.subject==='string');
    const validInstant=t=>Number.isFinite(t)&&Number.isFinite(new Date(t).getTime());
    const events=data.events.filter(e=>e && typeof e.id==='string' && typeof e.title==='string' && typeof e.location==='string' && validInstant(e.start) && validInstant(e.end) && e.end>=e.start && typeof e.allDay==='boolean');
    if(tasks.length!==data.tasks.length || events.length!==data.events.length) throw new Error('La sauvegarde contient des entrées invalides');
    return {tasks:[...new Map(tasks.map(t=>[t.id,t])).values()],events:mergeEvents([],events)};
  }
  return {localDay,parseDate,parseICS,mergeEvents,conflicts,eventsOn,validState};
});
