# Terruá Club · Stellar Testnet · 27 de diciembre de 2026

Cinco cuentas ficticias, cinco participaciones confirmadas y ningún canje. Cada llamada a `record` usó el lote 20261227. El ledger 6471815 cerró a las 11:45:35 de Santiago (14:45:35 UTC).

[Contrato de demostración](https://stellar.expert/explorer/testnet/contract/CAJWEUCAOA7QCLEMZS7JHR5GQSZJ6AAESU5HV7K4E73RWHD2KP5QFKMD) · [Comprobantes](records.json) · [Eventos registrados](https://terrua.xyz/#eventos)

| ID | Actividad | Transacción | Consulta de estado | Repetición simulada |
|---|---|---|---|---|
| 1 | Compra | [772dbb90ea3b](https://stellar.expert/explorer/testnet/tx/772dbb90ea3b2878dc846ae1d5adea3f85f89f64d1a6673644e90251a021c964) | 1 · Registrada | AlreadyRecorded (#2) |
| 2 | Cata | [ca227dc29b7d](https://stellar.expert/explorer/testnet/tx/ca227dc29b7d3576325690b953653b66cb87a42d605ed54086fbf23e81520d3b) | 1 · Registrada | AlreadyRecorded (#2) |
| 3 | Visita | [3bbe002d028d](https://stellar.expert/explorer/testnet/tx/3bbe002d028db295435723d0236c45c1a727b0eb5b4f5e7438026ccf2028a121) | 1 · Registrada | AlreadyRecorded (#2) |
| 4 | Vendimia | [bb40cc02d2cd](https://stellar.expert/explorer/testnet/tx/bb40cc02d2cd5b4d9f85e664304cd6c41d3b46b28d1bdc644d06c270a2d6f1e7) | 1 · Registrada | AlreadyRecorded (#2) |
| 5 | Referido | [7118cce54d46](https://stellar.expert/explorer/testnet/tx/7118cce54d468d27ed0e304e0553f580acf349f86838131db0a9ea61123a27e6) | 1 · Registrada | AlreadyRecorded (#2) |

Las consultas de estado y los cinco intentos repetidos fueron simulaciones de lectura y de control, sin transacciones adicionales. Se usaron XLM de prueba de [Friendbot](https://stellar.expert/explorer/testnet/tx/213c0ad383f65a0bd08e72f33cf4d071edd88c2685d5e7e0624aab5028059a4a) y una [operación de preparación de cuentas](https://stellar.expert/explorer/testnet/tx/4097f989531299f1172497a0b6a35abe9e284a0388192939b960e05d7482c639). No se usaron datos reales de clientes ni se verificó el recorrido físico de un QR.

## Verificación

Desde esta carpeta, en un entorno Python 3.12 con `pip install stellar-sdk==17.1.0`, ejecuta `python verify.py` para comprobar firmas, cuentas, hashes, contrato, argumentos y resultados archivados. Ejecuta `python verify.py --online` para contrastar además las transacciones y sus resultados con Stellar RPC, incluida la fecha y el ledger. Los nodos pueden dejar de ofrecer datos históricos y Testnet puede reiniciarse. La comprobación local por sí sola no acredita inclusión en la red.

[Resumen del 23 de diciembre](../../release-v19/resumen.json)
