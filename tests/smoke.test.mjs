import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,existsSync} from 'node:fs';
import {advance, scenarios,makeReceipt} from '../dist/simulacion/sim.mjs';
for (const key of Object.keys(scenarios)) test('Emitir y canjear una vez: '+key,()=>{
 const issue = advance('ready','validate'); assert.equal(issue.kind,'issue');
 const mint = makeReceipt('issue',1,new Date(0),key);
 assert.match(JSON.stringify(mint),/TX-DEMO-001/);
 assert.equal(advance(issue.state,'validate').kind,undefined);
 const redeem = advance(issue.state,'redeem'); assert.equal(redeem.kind,'redeem');
 const blocked = advance(redeem.state,'redeem');assert.equal(blocked.kind,'blocked');assert.equal(blocked.state,'redeemed');
 assert.equal(advance(redeem.state,'reset').state,'ready');
});
test('Los enlaces locales apuntan a archivos incluidos',()=>{
 for (const route of ['../dist/index.html','../dist/simulacion/index.html']){
  const u=new URL(route,import.meta.url),html=readFileSync(u,'utf8');
  for(const [,path] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
   if(/^(#|https?:|data:)/.test(path)) continue;
   const url=new URL(path,u);
   const target=url.pathname.endsWith('/')?new URL('index.html',url):url;
   assert.ok(existsSync(target),'Falta '+url.pathname);
  }
  assert.doesNotMatch(html,/<video\b|\.mp4/);
 }
});
