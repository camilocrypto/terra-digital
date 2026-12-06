/** Render a real RPC simulation, not a transaction receipt. */
export function setupContractPreview(doc, api, scenarios){
  const el=k=>doc.getElementById(k);
  const jobs=new Map();
  let active=null,ticket=0;
  el('preview-contract').href=api.contractUrl;

  async function run(key){
    active=key;
    const mine=++ticket, title=scenarios[key].label==='Evento'?'Vendimia':scenarios[key].label;
    const status=el('preview-status'), fields=el('preview-fields'), retry=el('preview-retry');
    el('contract-preview').dataset.state='pending';
    fields.hidden=true;retry.hidden=true;
    status.textContent='Simulando '+title+' en Stellar Testnet…';
    let job=jobs.get(key);
    if(!job){
      job=Promise.resolve().then(()=>api.simulateActivity(key));
      jobs.set(key,job);
      const clear=()=>{if(jobs.get(key)===job)jobs.delete(key);};
      job.then(clear,clear);
    }
    try{
      const output=await job;
      if(mine!==ticket)return;
      el('contract-preview').dataset.state='ok';
      el('preview-function').textContent='record · actividad '+output.activityId;
      el('preview-value').textContent='Código '+output.value+' · El registro se aceptaría';
      el('preview-ledger').textContent=String(output.ledger);
      status.textContent='Simulación exitosa para '+title+'.';
      fields.hidden=false;
    }catch(error){
      if(mine!==ticket)return;
      el('contract-preview').dataset.state='error';
      status.textContent=error.userMessage||'Stellar Testnet no respondió. Puedes volver a simular.';
      retry.hidden=false;
    }
  }
  el('preview-retry').addEventListener('click',()=>{if(active)run(active);});
  return {run};
}
