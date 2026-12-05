import * as S from '@stellar/stellar-sdk';
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {network,addr,asId,op,make,prepare,simulate,send,confirm,read,fund} from '../src/stellar.mjs';
const hash = b => createHash('sha256').update(b).digest();
const [issuer,alice,bob] = Array.from({length:3},()=>S.Keypair.random());
const a=alice.publicKey(), b=bob.publicKey(), i=issuer.publicKey();
const wasm=readFileSync('contracts/membership/target/wasm32v1-none/release/terrua_membership.wasm');
const salt=randomBytes(32), wasmHash=hash(wasm);
const pre=new S.xdr.ContractIdPreimageFromAddress({address:new S.Address(i).toScAddress(),salt});
const contract=S.StrKey.encodeContract(hash(S.xdr.HashIdPreimage.envelopeTypeContractId(new S.xdr.HashIdPreimageContractId({
  networkId:hash(network),contractIdPreimage:S.xdr.ContractIdPreimage.contractIdPreimageFromAddress(pre),
})).toXDR()));
await Promise.all([i,a,b].map(fund));
console.log('Cuentas Testnet listas');
async function execute(label,kp,operation){
  const draft=await prepare(kp.publicKey(),operation);
  draft.sign(kp);
  const hash=draft.hash().toString('hex');
  console.log(label,hash);
  await send(draft.toXDR(),hash);
  const result=await confirm(hash);
  assert.ok(result,label+' no confirmado');
  return {hash,ledger:result.ledger};
}
const upload=await execute('upload',issuer,S.Operation.uploadContractWasm({wasm}));
const deployment=await execute('deploy',issuer,S.Operation.createCustomContract({
  address:new S.Address(i),wasmHash,salt,constructorArgs:[],
}));
const membership = account => read(account,op(contract,'membership',addr(account)));
assert.equal((await membership(a)) ?? null,null);
const mintA=await execute('mint A',alice,op(contract,'enroll',addr(a)));
const memberA=await membership(a);
assert.equal(memberA,1);
const wrong=await prepare(a,op(contract,'enroll',addr(b)));
assert.ok((await simulate(make(a,op(contract,'enroll',addr(a))))).error);
assert.ok((await simulate(make(a,op(contract,'transfer',addr(a),addr(b),asId(memberA))))).error);
assert.equal((await membership(b)) ?? null,null);
// An intervening verifier checks the prepared authorization names B, not just transaction source A.
const auth=wrong.operations[0].auth;
assert.equal(auth.length,1);
assert.equal(S.Address.fromScAddress(auth[0].credentials().address().address()).toString(),b);
wrong.sign(alice);
const wrongHash=wrong.hash().toString('hex');
let rejected=false;
try {
  await send(wrong.toXDR(),wrongHash);
  const result=await confirm(wrongHash);
  assert.ok(result,'resultado indeterminado');
} catch(e) {
  if(!/Envío no aceptado: ERROR|Transacción fallida/.test(e.message)) throw e;
  rejected=true;
}
assert.equal(rejected,true);
assert.equal((await membership(b)) ?? null,null);
const mintB=await execute('mint B',bob,op(contract,'enroll',addr(b)));
assert.equal(await membership(b),2);
assert.equal(await membership(a),memberA);
assert.equal(await read(a,op(contract,'owner',asId(memberA))),a);
const evidence={network:'Stellar Testnet',contract,wasmHash:wasmHash.toString('hex'),issuer:i,upload,deployment,members:[{account:a,id:1,...mintA},{account:b,id:2,...mintB}],checks:{sameIdOnFreshRead:true,duplicateSimulationRejected:true,transferSimulationRejected:true,otherAccountWriteRejected:true},checkedAt:new Date().toISOString()};
writeFileSync('dist/membresia/testnet.json',JSON.stringify(evidence,null,2)+'\n');
console.log(JSON.stringify(evidence,null,2));
