# Terruá v18 · vista previa

Entrega de Drive: portada, simulador y sandbox Privy. El simulador usa Stellar Testnet para consultas y simulaciones; abre `/privy/` para la prueba de firma y canje de una visita ficticia. El sandbox requiere un App ID público propio y que el origen del despliegue esté autorizado en Privy. No contiene secretos ni credenciales, y no sustituye el flujo NFT de membresía de la rama principal. Los videos ocultos y los documentos internos quedan fuera de esta publicación.

Desde la raíz del repo: `npm ci --prefix release-v18/privy`, `node scripts/build-v18.mjs` y servir `site-dist` desde la raíz de un servidor estático. Pruebas: `node --test release-v18/tests/*.test.mjs` y `npm --prefix release-v18/privy test`.
