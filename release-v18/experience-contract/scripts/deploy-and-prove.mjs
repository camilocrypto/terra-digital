import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {Address,BASE_FEE,Contract,Keypair,Networks,Operation,TransactionBuilder,nativeToScVal,rpc,scValToNative} from '@stellar/stellar-sdk';

const [wasmPath,outPath,flag]=process.argv.slice(2);
if(!wasmPath||!outPath||flag!=='--stellar-testnet') throw Error('Usage: node deploy-and-prove.mjs <wasm> <evidence.json> --stellar-testnet');
const server=new rpc.Server('https://soroban-testnet.stellar.org',{timeout:20_000});
const network=await server.getNetwork();
assert.equal(network.passphrase,Networks.TESTNET);
const signer=Keypair.random(), account=signer.publicKey();
const fund=await fetch('https://friendbot.stellar.org/?addr='+encodeURIComponent(account),{signal:AbortSignal.timeout(35_000)});
if(!fund.ok)throw Error('Friendbot HTTP '+fund.status);
async function build(op) {
  const source=await server.getAccount(account);
  return new TransactionBuilder(source,{fee:BASE_FEE,networkPassphrase:Networks.TESTNET}).addOperation(op).setTimeout(90).build();
}
async function submit(op){
  const tx=await server.prepareTransaction(await build(op));
  tx.sign(signer);
  const hash=Buffer.from(tx.hash()).toString('hex');
  const send=await server.sendTransaction(tx);
  assert.ok(['PENDING','DUPLICATE'].includes(send.status),'Submit: '+send.status);
  const confirmed=await server.pollTransaction(hash,{attempts:18});
  assert.equal(confirmed.status,'SUCCESS','Not confirmed: '+hash);
  return {hash,ledger:confirmed.ledger,value:scValToNative(confirmed.returnValue)};
}
const wasm=await readFile(wasmPath);
const upload=await submit(Operation.uploadContractWasm({wasm}));
const wasmHash=createHash('sha256').update(wasm).digest();
assert.equal(Buffer.from(upload.value).toString('hex'),wasmHash.toString('hex'));
const deployment=await submit(Operation.createCustomContract({address:new Address(account),wasmHash}));
const contract=deployment.value, api=new Contract(contract);
const run=randomBytes(4).readUInt32BE();
const args=(id)=>[new Address(account).toScVal(),nativeToScVal(id,{type:'u32'}),nativeToScVal(run,{type:'u32'})];
const evidence={network:'testnet',contract,wasmSha256:wasmHash.toString('hex'),deploy:{hash:deployment.hash,ledger:deployment.ledger},account,run,examples:{}};
console.log('Contract:',contract,'deployment:',deployment.hash);
const activities=['compra','cata','visita','evento','referido'];
for(const [i,name] of activities.entries()){
  const arg=args(i+1);
  const result=await submit(api.call('record',...arg));assert.equal(result.value,1);
  const redeem=await submit(api.call('redeem',...arg));assert.equal(redeem.value,2);
  const check=await server.simulateTransaction(await build(api.call('status',...arg)));assert.equal(scValToNative(check.result.retval),2);
  const repeat=await server.simulateTransaction(await build(api.call('redeem',...arg)));
  assert(rpc.Api.isSimulationError(repeat)&&/Error\(Contract, #4\)/i.test(repeat.error), 'Wrong duplicate behavior: '+repeat.error);
  evidence.examples[name]={record:{hash:result.hash,ledger:result.ledger},redeem:{hash:redeem.hash,ledger:redeem.ledger}};
  await writeFile(outPath,JSON.stringify(evidence,null,2)+'\n');
  console.log(name,result.hash,redeem.hash,'duplicate rejected in simulation');
}
