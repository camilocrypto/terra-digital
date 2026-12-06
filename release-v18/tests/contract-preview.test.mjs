import assert from 'node:assert/strict';
import {test} from 'node:test';
import {setupContractPreview} from '../site/simulacion/contract-preview.mjs';
import {scenarios} from '../site/simulacion/scenarios.mjs';

function harness(simulateActivity){
  const nodes=new Map();
  const lookup=k=>{
    if(!nodes.has(k))nodes.set(k,{dataset:{},events:{},addEventListener(e,f){this.events[e]=f;}});
    return nodes.get(k);
  };
  const ui=setupContractPreview({getElementById:lookup},{simulateActivity,contractUrl:'https://unit.test/contract/'},scenarios);
  return {ui,lookup};
}

test('ignores an older response when switching to another scenario',async()=>{
  const pending={};
  const {ui,lookup}=harness(k=>new Promise(resolve=>{pending[k]=resolve;}));
  const a=ui.run('cata'),b=ui.run('visita');await Promise.resolve();
  pending.visita({activityId:3,value:1,ledger:100});await b;
  pending.cata({activityId:2,value:1,ledger:101});await a;
  assert.equal(lookup('preview-status').textContent,'Simulación exitosa para Visita.');
  assert.equal(lookup('preview-function').textContent,'record · actividad 3');
  assert.equal(lookup('preview-ledger').textContent,'100');
  assert.equal(lookup('preview-fields').hidden,false);
});

test('deduplicates in-flight clicks, and does not manufacture a result on RPC failure',async()=>{
  let calls=0;
  const {ui,lookup}=harness(async()=>{calls++;throw Error('offline');});
  await Promise.all([ui.run('evento'),ui.run('evento')]);assert.equal(calls,1);
  assert.equal(lookup('contract-preview').dataset.state,'error');assert(lookup('preview-fields').hidden);
  assert.equal(lookup('preview-retry').hidden,false);
  await ui.run('evento');assert.equal(calls,2);
});
