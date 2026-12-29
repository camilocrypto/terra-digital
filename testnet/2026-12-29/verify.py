"""Verify archived Terruá testnet transactions; --online checks live RPC."""
import json, sys
from datetime import datetime
from pathlib import Path
from stellar_sdk import Address, Keypair, Network, SorobanServer, TransactionEnvelope, scval, xdr

assert __debug__
data=json.loads(Path(__file__).with_name('records.json').read_text())
assert data['network']=='Stellar Testnet' and data['synthetic'] is True and data['run']==20261229
assert data['contract']=='CAJWEUCAOA7QCLEMZS7JHR5GQSZJ6AAESU5HV7K4E73RWHD2KP5QFKMD'
rpc=SorobanServer('https://soroban-testnet.stellar.org') if '--online' in sys.argv else None
records=data['records']; redemptions=data['redemptions']
assert len(records)==len({r['participant'] for r in records})==data['registered']==5
assert len(redemptions)==data['redeemed']==2
assert {r['activityId'] for r in records}==set(range(1,6))
assert {r['activityId'] for r in redemptions}=={2,4}
assert len({r['hash'] for r in records+redemptions})==7
participants={r['activityId']:r['participant'] for r in records}
for method,rows,state in [('record',records,1),('redeem',redemptions,2)]:
 for r in rows:
  env=TransactionEnvelope.from_xdr(r['envelopeXdr'],Network.TESTNET_NETWORK_PASSPHRASE)
  assert env.hash_hex()==r['hash'] and env.transaction.source.account_id==participants[r['activityId']]==r['participant']
  Keypair.from_public_key(r['participant']).verify(env.hash(),env.signatures[0].signature)
  op,=env.transaction.operations
  call=op.host_function.invoke_contract
  assert call.function_name.sc_symbol==method.encode()
  assert Address.from_xdr_sc_address(call.contract_address).address==data['contract']
  user,activity,run=map(scval.to_native,call.args)
  assert user.address==r['participant'] and activity==r['activityId'] and run==data['run']
  assert xdr.TransactionResult.from_xdr(r['resultXdr']).result.code.name=='txSUCCESS'
  assert r['contractStatus']==state and r['statusCheckedAtLedger']>=r['ledger']
  if rpc:
   t=rpc.get_transaction(r['hash'])
   assert t.status.value=='SUCCESS' and t.ledger==r['ledger']
   assert int(t.create_at)==int(datetime.fromisoformat(r['santiago']).timestamp())
   assert (t.envelope_xdr,t.result_xdr)==(r['envelopeXdr'],r['resultXdr'])
  print('OK',method,r['activity'],r['hash'])
checks=data['checks']
assert len(checks)==12 and all(c['simulationOnly'] for c in checks)
assert sum(c['result']=='AlreadyRecorded (#2)' for c in checks)==5
assert sum(c['result']=='AlreadyRedeemed (#4)' for c in checks)==2
assert sum(c['result']=='NotRecorded (#3)' for c in checks)==5
print('5 registros, 2 canjes; 7 duplicados y 5 canjes prematuros rechazados en simulación (archivo).')
