import assert from 'node:assert/strict';
import {test} from 'node:test';
import {checkReceipt,decodeSignature,requireSourceAuth,visitStep,newVisit} from '../src/stellar.mjs';
test('accepts exactly 64 signature bytes and never marks not-found as confirmed',()=>{
 assert.equal(decodeSignature('0x'+'aa'.repeat(64)).length,64);
 assert.throws(()=>decodeSignature('0x'+'aa'.repeat(32)));
 assert.equal(checkReceipt({status:'NOT_FOUND',latestLedgerCloseTime:100},{expiry:120}),'pending');
 assert.equal(checkReceipt({status:'NOT_FOUND',latestLedgerCloseTime:130},{expiry:120}),'expired');
 assert.equal(checkReceipt({status:'SUCCESS'},{expiry:120}),'confirm');
});
test('only accepts Soroban authorization by the transaction source',()=>{
 const tx=(source,name)=>({source,operations:[{type:'invokeHostFunction',auth:[{credentials:{type:name}}]}]});
 assert.doesNotThrow(()=>requireSourceAuth(tx('A','sorobanCredentialsSourceAccount'),'A'));
 assert.throws(()=>requireSourceAuth(tx('A','sorobanCredentialsAddress'),'A'));
 assert.throws(()=>requireSourceAuth(tx('B','sorobanCredentialsSourceAccount'),'A'));
});
test('a pending transaction blocks a second signature request and completed visit is closed',()=>{
 const flow=newVisit();assert.equal(visitStep(flow),'record');
 assert.equal(visitStep({...flow,pending:{hash:'demo'}}),'pending');
 assert.equal(visitStep({...flow,record:'ok'}),'redeem');
 assert.equal(visitStep({...flow,record:'ok',redeem:'ok'}),'done');
});
