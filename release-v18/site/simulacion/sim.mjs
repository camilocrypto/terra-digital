import {scenarios} from './scenarios.mjs';
import {setupTestnet} from './testnet-client.mjs?v=18';
import {setupContractPreview} from './contract-preview.mjs?v=18';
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
 const purchaseLink=new URLSearchParams(window.location.search).get('actividad')==='compra';
 let active=purchaseLink?'compra':'cata',sequence=0,map=null;
 const cases=Object.fromEntries(Object.keys(scenarios).map(k=>[k,{state:states.ready,issued:null,redeemed:null,rows:[]}]));
 const all=[...d.querySelectorAll('[data-case]')];
 const create=(tag,value,klass)=>{const el=d.createElement(tag);if(value!==undefined)el.textContent=value;if(klass)el.className=klass;return el;};
 function receiptNode(r){
  const blocked=r.result==='REJECTED_LOCAL',row=create('details',undefined,'panel tx-row');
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
 const testnet=setupTestnet(d,scenarios);
 const preview=setupContractPreview(d,testnet,scenarios);
 function showRows(c){
   c.rows.forEach((r,i)=>{r.open=i===0;});id('tx-list').replaceChildren(...c.rows);
   const receipts=id('transacciones');
   receipts.hidden=!c.rows.length;
   if(!c.rows.length)receipts.open=false;
 }
 let enteredFrom=null;
 const isStacked=()=>window.matchMedia('(max-width:56rem) and (min-height:34.01rem), (max-width:38rem)').matches;
 const setDemoOpen=(open,source=null,moveFocus=true)=>{
  const demo=id('demo'),menu=id('simulation-menu');
  demo.hidden=!open;
  if(!moveFocus)return;
  if(open){
   enteredFrom=source;
   const heading=id('case-title');heading.focus({preventScroll:true});
   const b=heading.getBoundingClientRect();
   if(isStacked()&&(b.top<0||b.bottom>window.innerHeight-110))heading.scrollIntoView({block:'nearest'});
  }else{
   const restore=enteredFrom?.hasAttribute('data-pin')||menu.contains(enteredFrom);
   const control=restore?enteredFrom:menu.querySelector('[aria-pressed="true"]');
   control.focus({preventScroll:true});control.scrollIntoView({block:'nearest'});
   if(/^#(?:demo|transacciones|(?:tx-demo|intento-demo)-)/i.test(window.location.hash))history.replaceState(history.state,'',window.location.pathname+window.location.search);
  }
 };
 id('close-demo').addEventListener('click',()=>setDemoOpen(false));
 if(/^#(?:demo(?:-title)?|transacciones|(?:tx-demo|intento-demo)-\d+)$/i.test(window.location.hash)){setDemoOpen(true,null,false);preview.run(active);}
 const view=()=>{
  const c=cases[active],info=scenarios[active];
  const ready=c.state===states.ready, issued=c.state===states.issued, used=c.state===states.redeemed;
  all.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.case===active)));
  id('case-title').textContent=info.title;id('benefit-title').textContent=info.benefit;
  id('host-copy').textContent=info.trigger;
  id('benefit-state').textContent=ready?'Por validar':issued?'Beneficio desbloqueado':'Beneficio canjeado';
  id('benefit-copy').textContent=ready?'Disponible después de simular la validación.':issued?'Disponible para un solo canje.':'Ya se usó y no se puede volver a canjear.';
  id('validate').hidden=!ready;id('redeem').hidden=!issued;id('retry').hidden=!used;id('reset').hidden=ready;
  id('ejemplo-compra').hidden=active!=='compra';
  showRows(c);map?.select(active);testnet.select(active);
 };
 for(const b of all)b.addEventListener('click',()=>{
  const k=b.dataset.case;if(!Object.hasOwn(cases,k))return;
  if(active!==k){id('transacciones').open=false;id('testnet-example').open=false;say('');}
  active=k;view();setDemoOpen(true,b);preview.run(k);
 });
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
    say(res.kind==='issue'?'Validación simulada. Ya puedes canjear.':res.kind==='redeem'?'Canje simulado registrado.':res.kind==='blocked'?'Segundo canje rechazado. El beneficio ya se usó.':'Simulación reiniciada.');
    const next={validate:'redeem',redeem:'retry',reset:'validate'}[key];
    if(next){const control=id(next);control.focus({preventScroll:true});control.scrollIntoView({block:'nearest',inline:'nearest'});}
  });
 }
 view();
 if(purchaseLink){
   setDemoOpen(true,null,false);
   if(window.location.hash==='#ejemplo-compra')requestAnimationFrame(()=>id('ejemplo-compra').scrollIntoView({block:'start'}));
   if(!/^#(?:demo(?:-title)?|transacciones|(?:tx-demo|intento-demo)-\d+)$/i.test(window.location.hash))preview.run(active);
 }
 if(!navigator.connection?.saveData)import('./vine.mjs?v=editorial14').then(({mount})=>{
   map=mount(id('world-viewport'),id('world-canvas'),all.filter(x=>x.hasAttribute('data-pin')),(enabled)=>{
     id('vine-world').dataset.render=enabled?'webgl':'map';id('rotate').hidden=!enabled;id('map-mode').textContent=enabled?'Viñedo 3D':'Mapa interactivo';
   });
   map?.select(active);id('rotate').addEventListener('click',()=>map?.rotate());
 }).catch(()=>{});
}
if(typeof document!=='undefined')start();
