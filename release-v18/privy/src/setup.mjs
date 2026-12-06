const el=id=>document.getElementById(id);
el('sandbox-origin').textContent=location.origin;
el('config').addEventListener('submit',async event=>{
  event.preventDefault();
  const id=el('app-id').value.trim(), client=el('client-id').value.trim();
  const valid=s=>/^[a-zA-Z0-9_-]{12,80}$/.test(s);
  if(!valid(id)||(client&&!valid(client))){el('setup-status').textContent='Revisa que hayas pegado solo los identificadores públicos, sin espacios.';return;}
  const button=event.currentTarget.querySelector('button');
  button.disabled=true;el('setup-status').textContent='Cargando el SDK de Privy…';
  try{
    const {mount}=await import('./wallet.jsx');
    mount(el('privy-root'),id,client||undefined);
    el('workspace').hidden=false;el('setup').hidden=true;
    el('workspace').scrollIntoView({block:'nearest'});
  }catch{
    el('setup-status').textContent='No se pudo cargar el SDK. Comprueba la conexión y vuelve a intentar.';
  }finally{button.disabled=false;}
});
el('clear-config').addEventListener('click',()=>location.reload());
