import { JSDOM } from 'jsdom';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const mode=process.argv[2];
const evidence=JSON.parse(readFileSync('./dist/membresia/testnet.json','utf8'));
const dom=new JSDOM(readFileSync('./dist/membresia/index.html','utf8'),{url:'http://localhost:8681/membresia/'});
Object.assign(globalThis,{window:dom.window,document:dom.window.document,localStorage:dom.window.localStorage,self:dom.window});
const raw=fetch;
globalThis.fetch=(url,...args)=>String(url)==='./testnet.json'?Promise.resolve(new Response(JSON.stringify(evidence))):raw(url,...args);
let allow=true;
window.confirm=()=>allow;
await import('../dist/membresia/membership.js');
const $=id=>document.getElementById(id);
async function until(fn){
 for(let i=0;i<420;i++){if(fn())return;await new Promise(r=>setTimeout(r,250));}
 throw Error('El estado visible no coincide: '+$('status').textContent);
}
assert.equal($('view').disabled,false);
$('address').value=mode==='reload'?process.argv[3]:evidence.members[0].account;
$('view').click();
await until(()=>$('status').textContent==='Membresía encontrada en Testnet.');
assert.equal($('number').textContent,mode==='reload'?process.argv[4]:'Membresía #1');
if(mode==='reload'){console.log('UI sesión nueva: '+$('number').textContent);process.exit(0);}
$('temporary').click();
await until(()=>$('activate').disabled===false);
const account=$('address').value;
assert.match(account,/^G[A-Z2-7]{55}$/);
allow=false;$('activate').click();
await until(()=>$('status').textContent.includes('Firma cancelada.'));
assert.equal($('card').hidden,true);
allow=true;$('activate').click();
await until(()=>$('status').textContent==='Membresía activada y verificada en Stellar Testnet.');
assert.match($('receipt').href,/testnet\/tx\/[0-9a-f]{64}$/);
const id=$('number').textContent,receipt=$('receipt').href;
$('activate').click();
await until(()=>$('status').textContent.includes('No se emitió otra.'));
assert.equal($('number').textContent,id);
console.log(JSON.stringify({account,id,receipt,ui:['consulta','cuenta temporal','firma cancelada','alta real','recibo propio','duplicado evitado']}));
