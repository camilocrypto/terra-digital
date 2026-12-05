import {Keypair,StrKey,TransactionBuilder} from '@stellar/stellar-sdk';
import {requestAccess,getNetworkDetails,signTransaction} from '@stellar/freighter-api';
import {network,addr,op,prepare,send,confirm,read,fund} from './stellar.mjs';
const $=id=>document.getElementById(id);
const status=message=>{$('status').textContent=message;};
const explorer='https://stellar.expert/explorer/testnet';
let contract, wallet=null, busy=false;
const pending=new Map();
function saved(account,value){
  const key='terrua.testnet.'+contract+'.'+account;
  if(value){ pending.set(key,value); try{localStorage.setItem(key,value);}catch{} }
  try{return localStorage.getItem(key)||pending.get(key);}catch{return pending.get(key);}
}
function clear(account) {
  const key='terrua.testnet.'+contract+'.'+account; pending.delete(key);
  try{localStorage.removeItem(key);}catch{}
}
function controls(){
  for(const b of ['connect','temporary','view']) $(b).disabled=busy||!contract;
  $('activate').disabled=busy||!contract||!wallet;
}
async function task(fn){
  if(busy)return;
  busy=true;controls();$('card').hidden=true;
  try{await fn();}catch(e){status(e.message||'No se pudo completar la operación.');}finally{busy=false;controls();}
}
async function assertNetwork(){
  const info=await getNetworkDetails();
  if(info.error||info.networkPassphrase!==network)throw Error('Selecciona Stellar Testnet en Freighter y vuelve a conectar.');
}
function select(account,sign,type){
  wallet={account,sign};$('address').value=account;$('account').textContent=type+': '+account;
}
const getId=account=>read(account,op(contract,'membership',addr(account)));
function show(account,id,receipt){
  $('number').textContent='Membresía #'+id;
  $('holder').textContent=account;
  $('ledger').textContent=receipt?'Emisión confirmada en el ledger '+receipt.ledger+'.':'Identificador verificado al consultar el contrato.';
  const link=$('receipt');link.hidden=!receipt;
  if(receipt)link.href=explorer+'/tx/'+receipt.hash;
  else link.removeAttribute('href');
  $('card').hidden=false;
}
$('connect').onclick=()=>task(async()=>{
  wallet=null;$('account').textContent='';
  status('Conectando Freighter…');
  const access=await requestAccess();
  if(access.error||!StrKey.isValidEd25519PublicKey(access.address||''))throw Error('No se pudo conectar a Freighter. Comprueba que la extensión esté instalada y desbloqueada.');
  await assertNetwork();
  select(access.address,async draft=>{
    await assertNetwork();
    const result=await signTransaction(draft.toXDR(),{networkPassphrase:network,address:access.address});
    if(result.error||!result.signedTxXdr)throw Error('Firma cancelada o no disponible. No se envió ninguna transacción.');
    return result.signedTxXdr;
  },'Freighter');
  status('Cuenta conectada a Testnet.');
});
$('temporary').onclick=()=>task(async()=>{
  if (wallet && !window.confirm('¿Reemplazar la cuenta conectada en esta pestaña?')) return;
  status('Creando una cuenta temporal con XLM de prueba…');
  const key=Keypair.random(),account=key.publicKey();
  await fund(account);
  select(account,draft=>{
    if(!window.confirm('¿Firmar el alta usando esta cuenta temporal y XLM de prueba?'))throw Error('Firma cancelada. No se envió ninguna transacción.');
    draft.sign(key);return draft.toXDR();
  },'Cuenta temporal');
  status('Cuenta temporal lista. Copia su dirección si quieres volver a consultar su membresía.');
});
$('lookup').onsubmit=e=>{
  e.preventDefault();task(async()=>{
    const account=$('address').value.trim();
    if(!StrKey.isValidEd25519PublicKey(account))throw Error('Ingresa una dirección pública de Stellar válida (empieza con G).');
    status('Consultando el contrato en Testnet…');
    const id=await getId(account);
    if(id==null){status('Esta cuenta aún no tiene membresía.');return;}
    show(account,id,null);status('Membresía encontrada en Testnet.');
  });
};
$('activate').onclick=()=>task(async()=>{
  const {account,sign}=wallet;
  status('Consultando el contrato antes de emitir…');
  const existing=await getId(account);
  if(existing!=null){show(account,existing,null);status('Esta cuenta ya tiene una membresía. No se emitió otra.');return;}
  let hash=saved(account),result;
  if(hash){
    status('Hay una emisión anterior sin verificar. Consultando su estado…');
    const [pendingHash,expires] = hash.split(':');
    hash=pendingHash;
    try{result=await confirm(hash);}catch(e){if(e.message.startsWith('Transacción fallida'))clear(account);throw e;}
    if(!result){
      if(Number(expires) && Date.now()>Number(expires)+15000 && await getId(account)==null){
        clear(account);status('La emisión anterior expiró sin registrarse. Puedes elegir activar de nuevo.');
      }else status('No hay confirmación de la emisión anterior. No se ha reenviado.');
      return;
    }
  }else{
    const tx=await prepare(account,op(contract,'enroll',addr(account)));
    status('Esperando la firma del titular…');
    const signed=await sign(tx);
    hash=tx.hash().toString('hex');
    const signedTx=TransactionBuilder.fromXDR(signed,network);
    if(signedTx.hash().toString('hex')!==hash||signedTx.source!==account||!signedTx.signatures.length)throw Error('La firma no corresponde a la operación preparada.');
    saved(account,hash+':'+Number(signedTx.timeBounds.maxTime)*1000);
    status('Enviando el alta a Stellar Testnet…');
    try{await send(signed,hash);}catch(e){if(e.message==='Envío no aceptado: ERROR')clear(account);throw e;}
    status('Esperando confirmación de Stellar Testnet…');
    try{result=await confirm(hash);}catch(e){if(e.message.startsWith('Transacción fallida'))clear(account);throw e;}
    if(!result){status('Aún no hay confirmación. No reenvíes: consulta la membresía primero.');return;}
  }
  status('Transacción confirmada. Verificando el identificador en el contrato…');
  const id=await getId(account);
  if(id==null)throw Error('Transacción confirmada, pero la consulta aún no devuelve una membresía.');
  clear(account);show(account,id,{ledger:result.ledger,hash});
  status('Membresía activada y verificada en Stellar Testnet.');
});
try{
  const response=await fetch('./testnet.json',{cache:'no-cache'});
  if(!response.ok)throw Error('Falta configurar el contrato de Testnet.');
  const data=await response.json();
  if(data.network!=='Stellar Testnet'||!StrKey.isValidContract(data.contract))throw Error('El identificador de contrato no es válido.');
  contract=data.contract;$('contract').href=explorer+'/contract/'+contract;$('contract').hidden=false;
  status('Conecta una cuenta o consulta por dirección pública.');
}catch(e){status(e.message);}finally{controls();}
