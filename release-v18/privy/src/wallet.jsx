import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PrivyProvider,usePrivy} from '@privy-io/react-auth';
import {useCreateWallet,useSignRawHash} from '@privy-io/react-auth/extended-chains';
import {CONTRACT,EXPLORER,checkReceipt,decodeSignature,getStellar,hex,newVisit,prepareVisit,readVisit,saveVisit,visitStep} from './stellar.mjs';

class Boundary extends React.Component{
  state={error:false};
  static getDerivedStateFromError(){return {error:true};}
  render(){return this.state.error?<p role="alert">Privy no pudo iniciar. Revisa el App ID, el Client ID si lo usas, y los orígenes permitidos.</p>:this.props.children;}
}
function Wallet(){
  const {ready,authenticated,user,login,logout}=usePrivy();
  const {createWallet}=useCreateWallet(), {signRawHash}=useSignRawHash();
  const [justCreated,setJustCreated]=useState(null);
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const [funded,setFunded]=useState(null);
  const [flow,setFlow]=useState(null);
  const gate=useRef(false);
  const linked=(user?.linkedAccounts??[]).find(x=>x.type==='wallet'&&x.chainType==='stellar'&&x.walletClientType==='privy');
  const address=authenticated?(linked?.address??(justCreated?.owner===user?.id?justCreated?.address:null)):null;
  const activeAddress=useRef(address);activeAddress.current=address;
  useEffect(()=>{
    setFunded(null);
    setFlow(address?readVisit(address):null);
  },[address]);
  const onAction=async fn=>{
    if(gate.current)return;gate.current=true;setBusy(true);setStatus('');
    try{await fn();}
    catch(err){setStatus(err?.safeMessage||'No se pudo completar. Revisa Privy, la conexión o el saldo de prueba y vuelve a intentar.');}
    finally{gate.current=false;setBusy(false);}
  };
  const fail=msg=>Object.assign(new Error(msg),{safeMessage:msg});
  const local=(state,addr=address)=>{saveVisit(addr,state);if(activeAddress.current===addr)setFlow(state);};
  async function inspect(){
    const {server}=await getStellar();
    try{await server.getAccount(address);setFunded(true);setStatus('La cuenta existe en Stellar Testnet. Ya puedes intentar el registro.');}
    catch(err){
      if(/not found|no ledger entr|404/i.test(String(err?.message))){setFunded(false);setStatus('La wallet existe en Privy, pero la cuenta todavía no está activada en Stellar Testnet.');}
      else throw err;
    }
  }
  async function check(state,server,addr=address){
    const r=await server.pollTransaction(state.pending.hash,{attempts:7});
    if(activeAddress.current!==addr)return;
    const result=checkReceipt(r,state.pending);
    if(result==='confirm'){
      local({...state,[state.pending.method]:state.pending.hash,pending:null},addr);
      setStatus(state.pending.method==='record'?'Visita confirmada en Testnet. Ahora puedes canjear.':'Canje confirmado. El beneficio de prueba se marcó como usado.');
    }else if(result==='fail'||result==='expired'){
      local({...state,pending:null},addr);
      setStatus(result==='fail'?'Stellar rechazó la transacción. No cambió el estado de este flujo.':'La transacción expiró sin confirmarse. Puedes volver a intentar.');
    }else setStatus('Aún no se confirmó. Pulsa «Comprobar confirmación» antes de reintentar.');
  }
  async function sign(){
    const method=visitStep(flow), addr=address;
    if(method==='pending'){await check(flow,(await getStellar()).server,addr);return;}
    if(method!=='record'&&method!=='redeem')return;
    setStatus('Preparando la operación en Stellar Testnet…');
    const {tx,server,sdk,expiry}=await prepareVisit(addr,method,flow.run);
    if(activeAddress.current!==addr)throw fail('La cuenta cambió. No se envió nada.');
    const digest=tx.hash();
    setStatus('Firmando la operación que autorizaste con Privy…');
    let signature;
    try{({signature}=await signRawHash({address:addr,chainType:'stellar',hash:'0x'+hex(digest)}));}
    catch{throw fail('Privy no autorizó la firma o se canceló. No se envió ninguna transacción.');}
    const bytes=decodeSignature(signature);
    if(!sdk.Keypair.fromPublicKey(addr).verify(digest,bytes))throw fail('La firma no coincide con la wallet Stellar. No se envió nada.');
    if(activeAddress.current!==addr)throw fail('La cuenta cambió. No se envió nada.');
    tx.addSignature(addr,btoa(String.fromCharCode(...bytes)));
    const state={...flow,pending:{hash:hex(digest),method,expiry}};
    local(state,addr);
    setStatus('Enviando y comprobando la confirmación en Testnet…');
    try{
      const response=await server.sendTransaction(tx);
      if(response.status==='ERROR'){
        local({...state,pending:null},addr);
        setStatus('El nodo rechazó el envío. No se registró una operación confirmada.');
        return;
      }
      await check(state,server,addr);
    }catch{setStatus('No pude confirmar el envío. Pulsa «Comprobar confirmación» antes de reintentar.');}
  }
  if(!ready)return <><p className="eyebrow">Paso 2 · Conexión</p><h2>Iniciando Privy</h2><p role="status">Si no aparece el acceso, revisa el App ID y el origen permitido en el panel.</p></>;
  if(!authenticated)return <><p className="eyebrow">Paso 2 · Conexión</p><h2>Ingresa con correo</h2><p>El correo y el código se ingresan únicamente en el modal oficial de Privy. Usa la cuenta de prueba de tu app.</p><button className="button button--primary" onClick={()=>login()}>Abrir login de Privy</button></>;
  const step=flow?visitStep(flow):null;
  return <>
    <p className="eyebrow">Paso 3 · Visita de prueba</p><h2>Tu wallet de Terrua</h2>
    {!address?<><p>Crea una wallet Stellar integrada para este usuario de prueba. No ingreses ni importes una seed.</p>
      <button className="button button--primary" disabled={busy} onClick={()=>onAction(async()=>{
        const {wallet}=await createWallet({chainType:'stellar'});
        if(!wallet?.address)throw fail('Privy no devolvió una dirección Stellar.');
        setJustCreated({owner:user.id,address:wallet.address});
        setStatus('Wallet creada. Ahora revisa si la dirección ya existe en Testnet.');
      })}>Crear wallet Stellar</button></>:<>
      <div className="wallet"><strong>Dirección Stellar de prueba</strong><div className="address"><code>{address}</code></div></div>
      <p>Solo se firma el registro o canje de una visita ficticia en el contrato de Terrua. No se transfieren tokens. La dirección de prueba y la operación son públicas en Testnet.</p>
      <div className="actions">
        {funded!==true&&<button className="button button--secondary" disabled={busy} onClick={()=>onAction(inspect)}>Comprobar cuenta en Testnet</button>}
        {funded===false&&<a className="button button--secondary" target="_blank" rel="noopener noreferrer" href={'https://friendbot.stellar.org/?addr='+encodeURIComponent(address)}>Activar cuenta con XLM de prueba</a>}
        {flow&&(funded===true||step==='pending')&&step!=='done'&&<button className="button button--primary" disabled={busy} onClick={()=>onAction(sign)}>{step==='pending'?'Comprobar confirmación':step==='redeem'?'Firmar canje en Testnet':'Firmar registro de visita'}</button>}
        {step==='done'&&<button className="button button--secondary" disabled={busy} onClick={()=>{local(newVisit());setStatus('Nueva visita de prueba. Los recibos anteriores siguen en Stellar.');}}>Nueva visita de prueba</button>}
      </div>
      {flow?.record&&<div className="receipt"><a href={EXPLORER+'tx/'+flow.record} target="_blank" rel="noopener noreferrer">Ver mi registro en Stellar Expert</a></div>}
      {flow?.redeem&&<div className="receipt"><a href={EXPLORER+'tx/'+flow.redeem} target="_blank" rel="noopener noreferrer">Ver mi canje en Stellar Expert</a></div>}
    </>}
    <p className="status" role="status">{status}</p>
    <div className="actions"><a className="text-link" href={EXPLORER+'contract/'+CONTRACT} target="_blank" rel="noopener noreferrer">Ver contrato de Terrua</a><button className="text-link" type="button" disabled={busy} onClick={()=>onAction(logout)}>Cerrar sesión</button></div>
  </>;
}
export function mount(element,appId,clientId){
  createRoot(element).render(<Boundary><PrivyProvider appId={appId} clientId={clientId} config={{loginMethods:['email'],appearance:{theme:'light',accentColor:'#752b40'}}}><Wallet/></PrivyProvider></Boundary>);
}
