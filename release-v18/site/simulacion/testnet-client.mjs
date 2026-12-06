import { evidence } from './testnet-data.mjs';

const TESTNET = 'Test SDF Network ; September 2015';
const RPC = 'https://soroban-testnet.stellar.org';
const EXPERT = 'https://stellar.expert/explorer/testnet/';
const ACTIVITY = Object.freeze({compra:1,cata:2,visita:3,evento:4,referido:5});
const userError = message => Object.assign(new Error(message),{userMessage: message});
const libraries = new Map();
function loadClassic(path){
  if(libraries.has(path))return libraries.get(path);
  const promise=new Promise((resolve,reject)=>{
    const s=document.createElement('script');s.src=new URL(path,import.meta.url).href;
    s.onload=resolve;s.onerror=()=>{s.remove();reject(userError('No se pudo cargar la conexión con Stellar. Vuelve a intentar.'));};
    document.head.append(s);
  });
  libraries.set(path,promise);promise.catch(()=>libraries.delete(path));return promise;
}

export function setupTestnet(d){
  const el=id=>d.getElementById(id);
  let serverPromise;
  const contractUrl=EXPERT+'contract/'+evidence.contract;
  function href(id,target){
    const a=el(id); a.hidden=!target;
    if(target)a.href=target;else a.removeAttribute('href');
  }
  function rpcServer(){
    if(!serverPromise){
      serverPromise=(async()=>{
        await loadClassic('../vendor/stellar/stellar-sdk-17.5.0.min.js');
        const node=new window.StellarSdk.rpc.Server(RPC,{timeout:12_000});
        if((await node.getNetwork()).passphrase!==TESTNET)throw userError('El nodo no corresponde a Stellar Testnet.');
        return node;
      })();
      serverPromise.catch(()=>{ serverPromise=null; });
    }
    return serverPromise;
  }
  async function simulateActivity(activity){
    if(!Object.hasOwn(ACTIVITY,activity))throw new Error('Actividad inválida');
    const rpc=await rpcServer();
    const sdk=window.StellarSdk;
    const account=evidence.account;
    const run=crypto.getRandomValues(new Uint32Array(1))[0];
    const source=await rpc.getAccount(account);
    const invocation=new sdk.Contract(evidence.contract).call('record',new sdk.Address(account).toScVal(),sdk.nativeToScVal(ACTIVITY[activity],{type:'u32'}),sdk.nativeToScVal(run,{type:'u32'}));
    const envelope=new sdk.TransactionBuilder(source,{fee:sdk.BASE_FEE,networkPassphrase:TESTNET}).addOperation(invocation).setTimeout(60).build();
    const result=await rpc.simulateTransaction(envelope);
    if(result.error||!result.result?.retval)throw userError('El nodo no pudo simular el contrato de Terrua para esta actividad. Vuelve a intentar.');
    const value=sdk.scValToNative(result.result.retval);
    if(value!==1||!Number.isSafeInteger(result.latestLedger)||result.latestLedger<1)throw userError('La respuesta del contrato no coincide con un registro válido.');
    return {value,ledger:result.latestLedger,activityId:ACTIVITY[activity]};
  }
  return {contractUrl,simulateActivity,select(activity){
    const example=evidence.examples[activity];
    href('example-record',example&&EXPERT+'tx/'+example.record.hash);
    href('example-redeem',example&&EXPERT+'tx/'+example.redeem.hash);
    href('example-contract',contractUrl);
  }};
}
