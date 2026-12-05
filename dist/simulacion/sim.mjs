import {scenarios} from './scenarios.mjs';
const states=Object.freeze({ready:'ready',issued:'issued',redeemed:'redeemed'});
export {scenarios};
export function advance(state,action){
 if(action==='reset')return {state:states.ready};
 if(action==='validate'&&state===states.ready)return {state:states.issued,kind:'issue'};
 if(action==='redeem'&&state===states.issued)return {state:states.redeemed,kind:'redeem'};
 if(action==='redeem'&&state===states.redeemed)return {state,kind:'blocked'};
 return {state};
}
export function makeReceipt(kind,index,at,scenario='cata',related=null){
 const d=scenarios[scenario];
 if(!d||!['issue','redeem','blocked'].includes(kind))throw new Error('Recibo fuera de la simulación');
 const issue=kind==='issue',blocked=kind==='blocked';
 const id=(blocked?'INTENTO':'TX')+'-DEMO-'+String(index).padStart(3,'0');
 return Object.freeze({id,scenario:d.label,simulation:true,submitted:false,ledger:null,fee_charged_xlm:0,operation:'invoke_host_function',contract:'Terrua Rewards (ejemplo)',experience:'DEMO-'+d.id+'-001',benefit:'BENEFICIO-'+d.id+'-001',time:at,result:blocked?'REJECTED_LOCAL':'SUCCESS_SIMULATED',related:issue?null:related,title:issue?'Validación · '+d.label:blocked?'Intento de doble canje':'Canje · '+d.label,method:issue?'validar_experiencia':'canjear_beneficio',event:issue?d.event:blocked?null:'beneficio_canjeado',role:issue?'Viñedo de ejemplo':'Socio de ejemplo',effect:issue?d.benefit+' disponible':blocked?'Sin cambios: beneficio ya utilizado':d.benefit+' canjeado',evidence:d.proof});
}
async function fingerprint(r,crypto=globalThis.crypto){
 if(!crypto?.subtle)return null;
 try{return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(r))))).map(v=>v.toString(16).padStart(2,'0')).join('');}catch{return null;}
}
export function start(d=document){
 const id=k=>d.getElementById(k), say=txt=>{id('feedback').textContent=txt;};
 let active='cata',sequence=0,map=null;
 const cases=Object.fromEntries(Object.keys(scenarios).map(k=>[k,{state:states.ready,issued:null,redeemed:null,rows:[]}]));
 const all=[...d.querySelectorAll('[data-case]')];
 const create=(tag,value,klass)=>{const el=d.createElement(tag);if(value!==undefined)el.textContent=value;if(klass)el.className=klass;return el;};
 function receiptNode(r){
  const blocked=r.result==='REJECTED_LOCAL',row=create('details',undefined,'tx-row');
  row.id=r.id.toLowerCase();row.dataset.outcome=blocked?'reject':'ok';
  const summary=create('summary'),heading=create('span',undefined,'tx-heading'),status=create('span',blocked?'Rechazado · No enviado':'Éxito simulado','tx-status');
  heading.append(create('strong',r.title),create('code',r.id));summary.append(heading,status);
  const info=create('dl',undefined,'tx-data');
  const entries=[['Fecha local',new Intl.DateTimeFormat('es-CL',{dateStyle:'short',timeStyle:'medium'}).format(new Date(r.time))],['Actor de ejemplo',r.role],['Acreditación',r.evidence],['Contrato',r.contract],['Operación',r.operation],['Función',r.method],['Evento simulado',r.event??'Ninguno'],['Resultado',r.effect],['Registro en Stellar','Ninguno · No enviada'],['Comisión cobrada','0 XLM']];
  if(r.related)entries.push(['Validación vinculada',r.related]);
  for(const [k,v] of entries){const pair=create('div');pair.append(create('dt',k),create('dd',v));info.append(pair);}
  row.append(summary,info);
  if(!blocked){
   const h=create('div',undefined,'tx-hash'),code=create('code','Calculando…');
   h.append(create('strong','Huella local SHA-256'),code,create('small','Identifica este recibo de demo. No es un hash de Stellar.'));
   row.append(h);fingerprint(r).then(value=>{code.textContent=value??'No disponible en este navegador';});
  }
  const json=create('details',undefined,'tx-json');json.append(create('summary','Ver datos de la demo (JSON)'),create('pre',JSON.stringify(r,null,2)));row.append(json);
  return row;
 }
 function showRows(c){
   c.rows.forEach((r,i)=>{r.open=i===0;});id('tx-list').replaceChildren(...c.rows);id('tx-empty').hidden=!!c.rows.length;
 }
 const view=()=>{
  const c=cases[active],info=scenarios[active];
  const ready=c.state===states.ready, issued=c.state===states.issued, used=c.state===states.redeemed;
  all.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.case===active)));
  id('case-title').textContent=info.title;id('benefit-title').textContent=info.benefit;
  id('host-step').dataset.state=ready?'active':'done';id('proof-step').dataset.state=ready?'wait':'done';id('benefit-step').dataset.state=ready?'wait':issued?'active':'done';
  id('validate').hidden=!ready;id('host-copy').textContent=ready?info.trigger:info.proof+'.';
  id('proof').hidden=ready;
  if(c.issued)id('proof').setAttribute('href','#'+c.issued.toLowerCase());
  id('proof-title').textContent=ready?'Aún sin validar':'Validación registrada';
  id('proof-copy').textContent=ready?'La prueba aparecerá cuando la viña confirme la actividad.':'Abre el recibo para ver qué registraría el contrato.';
  id('benefit-copy').textContent=ready?'Bloqueado hasta validar la actividad.':issued?'Disponible para un solo canje.':'Ya canjeado. No se puede volver a usar.';
  id('redeem').hidden=used;id('redeem').disabled=!issued;id('retry').hidden=!used;id('redeem-proof').hidden=!used;
  if(c.redeemed)id('redeem-proof').setAttribute('href','#'+c.redeemed.toLowerCase());
  showRows(c);map?.select(active);
 };
 for(const b of all)b.addEventListener('click',()=>{
  const k=b.dataset.case;if(!Object.hasOwn(cases,k))return;
  active=k;view();say('Estás probando: '+scenarios[k].title+'.');
  if(b.hasAttribute('data-pin')||b.hasAttribute('data-open-demo')){id('demo-title').focus({preventScroll:true});id('demo').scrollIntoView({block:'start'});}
 });
 for(const key of ['proof','redeem-proof'])id(key).addEventListener('click',()=>{const row=id(id(key).getAttribute('href').slice(1));if(row)row.open=true;});
 for(const [key,action] of [['validate','validate'],['redeem','redeem'],['retry','redeem'],['reset','reset']]){
  id(key).addEventListener('click',()=>{
    const c=cases[active],res=advance(c.state,action);c.state=res.state;
    if(res.kind){
      const r=makeReceipt(res.kind,++sequence,new Date().toISOString(),active,c.issued);
      if(res.kind==='issue')c.issued=r.id;if(res.kind==='redeem')c.redeemed=r.id;
      c.rows.unshift(receiptNode(r));
    }
    if(key==='reset'){c.rows=[];c.issued=null;c.redeemed=null;}
    view();
    say(res.kind==='issue'?'Validación simulada aceptada. Tu beneficio ya está disponible.':res.kind==='redeem'?'Canje simulado registrado. El beneficio solo se puede usar una vez.':res.kind==='blocked'?'Segundo canje rechazado: este beneficio ya fue utilizado.':'Caso reiniciado. Puedes volver a validar esta actividad.');
    if(key==='validate')id('redeem').focus?.({preventScroll:true});
    if(key==='redeem')id('retry').focus?.({preventScroll:true});
    if(key==='reset')id('validate').focus?.({preventScroll:true});
  });
 }
 id('demo-title').tabIndex=-1;view();
 if(!navigator.connection?.saveData)import('./vine.mjs?v=terroir7').then(({mount})=>{
   map=mount(id('world-viewport'),id('world-canvas'),all.filter(x=>x.hasAttribute('data-pin')),(enabled)=>{
     id('vine-world').dataset.render=enabled?'webgl':'map';id('rotate').hidden=!enabled;id('map-mode').textContent=enabled?'Viñedo 3D':'Mapa interactivo';
   });
   map?.select(active);id('rotate').addEventListener('click',()=>map?.rotate());
 }).catch(()=>{});
}
if(typeof document!=='undefined')start();
