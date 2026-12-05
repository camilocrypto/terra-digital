import * as S from '@stellar/stellar-sdk';
export const network = S.Networks.TESTNET;
const url = 'https://soroban-testnet.stellar.org';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function rpc(method, params = {}) {
  const response = await fetch(url, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0', id:1, method, params}),
    signal:AbortSignal.timeout(15000),
  });
  const data = await response.json();
  if (!response.ok || data.error) throw Error(data.error?.message || 'RPC HTTP ' + response.status);
  return data.result;
}
export const addr = a => new S.Address(a).toScVal();
export const asId = n => S.nativeToScVal(n, {type:'u32'});
export const op = (contract,method,...args) => new S.Contract(contract).call(method,...args);
export function make(account,operation,sequence='0') {
  return new S.TransactionBuilder(new S.Account(account,sequence),{fee:'10000',networkPassphrase:network})
    .addOperation(operation).setTimeout(90).build();
}
export const simulate = tx => rpc('simulateTransaction',{transaction:tx.toXDR()});
export async function read(account,operation) {
  const data = await simulate(make(account,operation));
  if (data.error || !data.results?.[0]?.xdr) throw Error(data.error || 'Consulta sin resultado');
  return S.scValToNative(S.xdr.ScVal.fromXDR(data.results[0].xdr,'base64'));
}
export async function prepare(account,operation) {
  const res = await fetch('https://horizon-testnet.stellar.org/accounts/'+account,{signal:AbortSignal.timeout(15000)});
  if(!res.ok) throw Error(res.status===404?'La cuenta no está fondeada en Testnet.':'Horizon HTTP '+res.status);
  const {sequence} = await res.json();
  const draft = make(account,operation,sequence);
  const data = await simulate(draft);
  if (data.error) throw Error(data.error);
  return S.rpc.assembleTransaction(draft,data).build();
}
export async function send(signedXdr, expected) {
  const result = await rpc('sendTransaction',{transaction:signedXdr});
  if(!['PENDING','DUPLICATE'].includes(result.status)) throw Error('Envío no aceptado: '+result.status);
  if(result.hash!==expected) throw Error('El identificador de la transacción no coincide.');
}
export async function confirm(hash) {
  for(let tries=0; tries<22; tries++) {
    const result = await rpc('getTransaction',{hash});
    if(result.status==='SUCCESS') return result;
    if(result.status==='FAILED') throw Error('Transacción fallida; consulta el registro antes de reintentar.');
    await sleep(2500);
  }
  return null;
}
export async function fund(account) {
  const res = await fetch('https://friendbot.stellar.org/?addr='+account,{signal:AbortSignal.timeout(25000)});
  if(!res.ok) throw Error('Friendbot HTTP '+res.status);
  await res.arrayBuffer();
}
