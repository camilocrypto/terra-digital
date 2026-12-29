# Terruá Club · Stellar Testnet · 29 de diciembre de 2026

Cinco participantes ficticios, cinco registros confirmados y dos canjes de demostración. No representan usuarios, compras, asistencia ni recompensas reales. No se utilizaron fondos de mainnet.

[Contrato de demostración](https://stellar.expert/explorer/testnet/contract/CAJWEUCAOA7QCLEMZS7JHR5GQSZJ6AAESU5HV7K4E73RWHD2KP5QFKMD) · [Comprobantes](records.json) · [Eventos registrados](https://terrua.xyz/#eventos)

| Acción | Actividad | Transacción confirmada | Ledger | Hora Chile |
|---|---|---|---|---|
| Registro | Compra | [0592bc837ad1](https://stellar.expert/explorer/testnet/tx/0592bc837ad18e8c573557601e6faf1017f299688d013bf8be37e1b8c5b47443) | 6506151 | 11:26:56 |
| Registro | Cata | [6bbfce10697c](https://stellar.expert/explorer/testnet/tx/6bbfce10697c041aee0f958cd1d4cb21e74d56deaa0ea03b34254d5214ca3b5b) | 6506151 | 11:26:56 |
| Registro | Visita | [089d823e3788](https://stellar.expert/explorer/testnet/tx/089d823e378818e54880a2065fc45598238575c88555f4a8f8795b694f8a8a14) | 6506151 | 11:26:56 |
| Registro | Vendimia | [02f00368d5fd](https://stellar.expert/explorer/testnet/tx/02f00368d5fd7894aa496dd2c8f7be702881873e068592668d53b6ba88589a6b) | 6506152 | 11:27:01 |
| Registro | Referido | [530506fe2327](https://stellar.expert/explorer/testnet/tx/530506fe2327cf1cfc097b857b802f1a416a28da1958846675a7dc71839bc351) | 6506152 | 11:27:01 |
| Canje | Cata | [2a128e96015e](https://stellar.expert/explorer/testnet/tx/2a128e96015eabaa637a9169f2990e88268eaabe87a8a7d1603356b66c36df0b) | 6506152 | 11:27:01 |
| Canje | Vendimia | [c0c9e456e87c](https://stellar.expert/explorer/testnet/tx/c0c9e456e87cd9169e792fea9a92f6fe2cb8170168736fac93974504bb0bd112) | 6506153 | 11:27:06 |

Cinco registros duplicados, dos canjes duplicados y cinco canjes antes de registrar fueron rechazados en simulación, sin transacciones adicionales. Las consultas de estado confirmaron el registro (1) y los canjes (2).

Financiamiento de prueba: [Friendbot](https://stellar.expert/explorer/testnet/tx/ae9765053bbe3d5977ec00b166691f354bb8810582bdb64eb3efc870a8e8e004) y [creación de cuentas de prueba](https://stellar.expert/explorer/testnet/tx/4901db54d4bca3dfcef5195e44420cccdff43af82f6d914c6d3cec95df4cd6b2). Estas dos operaciones no se contabilizan como eventos.

## Verificación

Con Python 3.12 e instalación de `stellar-sdk==17.1.0`, ejecutar `python verify.py` para verificar firmas, argumentos y resultados. Usar `python verify.py --online` para cotejar con Stellar RPC. Los datos históricos de Testnet pueden dejar de estar disponibles.
