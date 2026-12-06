export const TESTNET='Test SDF Network ; September 2015';
export const RPC='https://soroban-testnet.stellar.org';
export const CONTRACT='CAJWEUCAOA7QCLEMZS7JHR5GQSZJ6AAESU5HV7K4E73RWHD2KP5QFKMD';
export const EXPLORER='https://stellar.expert/explorer/testnet/';
export const VISIT=3;
const validHash=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
export const newVisit=()=>({run:crypto.getRandomValues(new Uint32Array(1))[0],record:null,redeem:null,pending:null});
const storageKey=address=>'terrua-sandbox-v1:'+CONTRACT+':'+address;
export function readVisit(address){
  try{
    const flow=JSON.parse(sessionStorage.getItem(storageKey(address))??'null');
    if(!flow||!Number.isSafeInteger(flow.run)||flow.run<0||flow.run>4294967295)return newVisit();
    if((flow.record!==null&&!validHash(flow.record))||(flow.redeem!==null&&!validHash(flow.redeem)))return newVisit();
    if(flow.pending&&(!validHash(flow.pending.hash)||!['record','redeem'].includes(flow.pending.method)||!Number.isSafeInteger(flow.pending.expiry)))return newVisit();
    return flow;
  }catch{return newVisit();}
}
export function saveVisit(address,state){try{sessionStorage.setItem(storageKey(address),JSON.stringify(state));}catch{}}
export const hex=b=>Array.from(b,n=>n.toString(16).padStart(2,'0')).join('');
export function decodeSignature(value){
  if(typeof value!=='string'||!/^0x[0-9a-f]{128}$/i.test(value))throw Error('Privy no devolvió una firma Ed25519 válida.');
  return Uint8Array.from(value.slice(2).match(/../g),part=>Number.parseInt(part,16));
}
export function visitStep(state){
  if(state.pending)return 'pending';
  if(state.redeem)return 'done';
  return state.record?'redeem':'record';
}
export function checkReceipt(answer,pending){
  if(answer.status==='SUCCESS')return 'confirm';
  if(answer.status==='FAILED')return 'fail';
  if(Number(answer.latestLedgerCloseTime)>pending.expiry)return 'expired';
  return 'pending';
}
export function requireSourceAuth(tx,account){
  if(tx.source!==account || tx.operations.length!==1 || tx.operations[0].type!=='invokeHostFunction')throw Error('La transacción preparada no corresponde a esta wallet.');
  const auth=tx.operations[0].auth;
  if(!Array.isArray(auth)||!auth.length||auth.some(entry=>entry.credentials?.type!=='sorobanCredentialsSourceAccount')){
    throw Error('El contrato requiere una firma aparte. Este sandbox solo firma con la cuenta que envía la operación.');
  }
}
let connection;
export function getStellar(){
  if(!connection){
    connection=(async()=>{
      if(!window.StellarSdk){
        await new Promise((resolve,reject)=>{
          const script=document.createElement('script');script.src='/vendor/stellar/stellar-sdk-17.5.0.min.js';
          script.onload=resolve;
          script.onerror=()=>{script.remove();reject(Error('No se pudo cargar el SDK de Stellar.'));};
          document.head.append(script);
        });
      }
      const sdk=window.StellarSdk;
      const server=new sdk.rpc.Server(RPC,{timeout:12_000});
      if((await server.getNetwork()).passphrase!==TESTNET)throw Error('La conexión no corresponde a Stellar Testnet.');
      return {sdk,server};
    })();
    connection.catch(()=>{connection=null;});
  }
  return connection;
}
export async function prepareVisit(address,method,run){
  if(!['record','redeem'].includes(method)||!Number.isSafeInteger(run)||run<0||run>4294967295)throw Error('No se reconoce la operación de visita.');
  const {sdk,server}=await getStellar();
  if(!sdk.StrKey.isValidEd25519PublicKey(address))throw Error('La wallet no devolvió una dirección Stellar G válida.');
  const account=await server.getAccount(address);
  const expiry=Math.floor(Date.now()/1000)+120;
  const transaction=new sdk.TransactionBuilder(account,{fee:sdk.BASE_FEE,networkPassphrase:TESTNET,timebounds:{minTime:0,maxTime:expiry}})
    .addOperation(new sdk.Contract(CONTRACT).call(method,new sdk.Address(address).toScVal(),sdk.nativeToScVal(VISIT,{type:'u32'}),sdk.nativeToScVal(run,{type:'u32'}))).build();
  const prepared=await server.prepareTransaction(transaction);
  requireSourceAuth(prepared,address);
  return {tx:prepared,server,sdk,expiry};
}
