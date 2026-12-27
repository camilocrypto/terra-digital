"""Verifica la coherencia del archivo local. --online coteja los datos con Stellar RPC."""
import json, sys
from datetime import datetime
from pathlib import Path
from stellar_sdk import Address, Keypair, Network, SorobanServer, TransactionEnvelope, scval, xdr

if not __debug__:
    raise RuntimeError("Ejecuta Python sin -O para activar las comprobaciones")
data = json.loads(Path(__file__).with_name("records.json").read_text())
rpc = SorobanServer("https://soroban-testnet.stellar.org") if "--online" in sys.argv else None
assert data["network"] == "Stellar Testnet" and data["run"] == 20261227
assert data["contract"] == "CAJWEUCAOA7QCLEMZS7JHR5GQSZJ6AAESU5HV7K4E73RWHD2KP5QFKMD"
rows = data["records"]
assert len(rows) == len({r["participant"] for r in rows}) == len({r["hash"] for r in rows}) == 5
for i, r in enumerate(rows, 1):
    env = TransactionEnvelope.from_xdr(r["envelopeXdr"], Network.TESTNET_NETWORK_PASSPHRASE)
    assert env.hash_hex() == r["hash"]
    assert env.transaction.source.account_id == r["participant"]
    Keypair.from_public_key(r["participant"]).verify(env.hash(), env.signatures[0].signature)
    op, = env.transaction.operations
    call = op.host_function.invoke_contract
    assert call.function_name.sc_symbol == b"record"
    assert Address.from_xdr_sc_address(call.contract_address).address == data["contract"]
    user, activity, run = map(scval.to_native, call.args)
    assert user.address == r["participant"] and activity == i == r["activityId"] and run == data["run"]
    assert xdr.TransactionResult.from_xdr(r["resultXdr"]).result.code.name == "txSUCCESS"
    if rpc:
        t = rpc.get_transaction(r["hash"])
        assert t.status.value == "SUCCESS" and t.ledger == r["ledger"]
        assert int(t.create_at) == datetime.fromisoformat(r["santiago"]).timestamp()
        assert (t.envelope_xdr,t.result_xdr) == (r["envelopeXdr"],r["resultXdr"])
    print("OK", r["activity"], r["hash"])
