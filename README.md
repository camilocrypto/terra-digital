# Terruá | Membresía en Stellar Testnet

## Terruá Club · v19 · Stellar Instawards

[Demo v19](release-v19/) · [Resultados del piloto](release-v19/resumen.json) · [Contrato en Stellar Testnet](https://stellar.expert/explorer/testnet/contract/CAJWEUCAOA7QCLEMZS7JHR5GQSZJ6AAESU5HV7K4E73RWHD2KP5QFKMD)

[Nueva tanda del 27 de diciembre de 2026](testnet/2026-12-27/) · 5 participaciones confirmadas y 5 duplicados rechazados en simulación. Las dos tandas suman 10 participaciones y 2 canjes.

El piloto del 23 de diciembre de 2026 registró cinco participaciones y dos canjes en Stellar Testnet con cuentas ficticias. Los intentos de duplicación se rechazaron en simulación. Para el 23 de diciembre se publican solo resultados agregados.

| Propuesta para revisión | PDF | Editable |
|---|---|---|
| Español | [Abrir PDF](release-v19/Terrua_SOW_Instawards_ES.pdf) | [Word](release-v19/Terrua_SOW_Instawards_ES.docx) |
| English | [View PDF](release-v19/Terrua_SOW_Instawards_EN.pdf) | [Word](release-v19/Terrua_SOW_Instawards_EN.docx) |

El SOW propone integrar la membresía, el QR autorizado y el canje único en 30 días por US$4.990. La demo guarda las nuevas entradas y fotos en el navegador. Los QR de ejemplo no emiten transacciones.

Para revisar la v19 desde la raíz del repositorio, ejecuta `python3 -m http.server 8019 --bind 127.0.0.1 --directory release-v19` y abre [la propuesta](http://127.0.0.1:8019/#sow) o [el registro](http://127.0.0.1:8019/#eventos). La versión anterior y sus instrucciones se conservan a continuación.

---

Código editable de la portada editorial y de la simulación pública de Terrua. Esta copia corresponde al comportamiento visible el 5 de diciembre de 2026. No contiene credenciales, datos de clientes, documentos internos, material audiovisual oculto o privado ni configuración de despliegue del sitio original.

## Cómo abrirlo

1. Descarga y descomprime el ZIP completo. No saques el HTML de su carpeta: usa enlaces y módulos relativos.
2. En la raíz del proyecto ejecuta `npm ci` y `npm run build` con Node.js 22 o posterior.
3. En macOS/Linux: `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`.
   En Windows: `py -m http.server 8000 --bind 127.0.0.1 --directory dist`.
4. Abre `http://127.0.0.1:8000/` para la portada, `/membresia/` para Testnet y `/simulacion/` para la demo local. Cierra el servidor con Ctrl+C.
5. Después de editar, recarga el navegador. La simulación funciona sin wallet. La membresía de Testnet usa Freighter o una cuenta temporal exclusiva de esta prueba; no necesita base de datos.

## Dónde editar

| Archivo | Función |
| --- | --- |
| `dist/index.html` | Mensaje, navegación y secciones de la landing. |
| `dist/landing.css` | Tipografía, color, composición y comportamiento móvil. |
| `dist/terrua-vinedo-*.webp` | Imagen editorial en dos resoluciones. |
| `dist/simulacion/index.html` | Estructura y controles del simulador. |
| `dist/simulacion/scenarios.mjs` | Compra, cata, visita, vendimia y referido: textos, estados de ejemplo y beneficios. |
| `dist/simulacion/sim.mjs` | Validación, canje, rechazo de duplicado y recibos locales. |
| `dist/simulacion/sim.css` | Apariencia y adaptación móvil del simulador. |
| `dist/simulacion/vine.mjs` | Viñedo 3D interactivo y estaciones de demostración. |
| `dist/simulacion/mapa-vina.svg` | Vista alternativa cuando WebGL no está disponible. |
| `dist/vendor/` | Copia local de Three.js con su licencia. |

## Checklist de entrega

- Landing: «Probar simulación» abre `/simulacion/` y «Cómo funciona» lleva a la sección de la portada.
- Simulación: selecciona una actividad, valídala, canjea el beneficio y repite el canje; el segundo intento se debe rechazar.
- En móvil: revisar ancho, texto, controles y navegación; verificar que la simulación siga funcionando si el 3D no carga.
- Si tienen Node instalado, ejecutar `node --test tests/smoke.test.mjs` desde la carpeta del proyecto.
- Para otro alojamiento, publicar `dist/` como sitio estático sin cambiar la estructura de rutas.

## Prueba real en Stellar Testnet

La interfaz **Membresía** consulta el contrato Soroban configurado en `dist/membresia/testnet.json`. Conecta Freighter en **Testnet** con una cuenta fondeada, o crea una cuenta temporal con XLM de prueba. Confirma la firma de la cuenta titular y espera el envío, la confirmación y la consulta del identificador. Copia la dirección pública: puedes consultar el mismo ID en una nueva sesión. Una cuenta temporal no se puede recuperar para firmar si cierras la pestaña. Nunca introduzcas una clave privada en la web.

El contrato registra un identificador único y un propietario por membresía, rechaza duplicados y no admite transferencias. Es un contrato específico del piloto, no una implementación completa de un estándar NFT de marketplace. La prueba no maneja fondos reales ni datos personales. Testnet puede reiniciarse; un reinicio requiere desplegar y actualizar la configuración.

### Repetir las pruebas

- `npm test`: pruebas del simulador y verificación de enlaces locales.
- Compila el contrato con Rust `1.90.0`, el destino `wasm32v1-none` y el SDK Soroban fijado en `Cargo.toml`:

  ```sh
  rustup target add wasm32v1-none --toolchain 1.90.0
  cargo +1.90.0 build --locked --manifest-path contracts/membership/Cargo.toml --target wasm32v1-none --release
  npm run test:testnet
  ```

  El último comando usa Friendbot, crea tres cuentas temporales, despliega un contrato nuevo en Testnet, emite con dos titulares y comprueba consulta, duplicado, transferencia y alta a nombre de otra cuenta. Actualiza `dist/membresia/testnet.json` con los hashes, identificadores y ledger de esa ejecución. No guarda claves en disco.

- `npm run test:testnet:ui` comprueba la interfaz en un DOM automatizado contra el contrato real, incluida una emisión con cuenta temporal. No prueba la extensión Freighter ni un teléfono físico.
- [Evidencia de Testnet](dist/membresia/testnet.json): contrato, transacciones propias y verificaciones.

## Qué sigue siendo simulación

La portada y el viñedo interactivo vienen del código editable v11. En **Simulación**, los recibos `TX-DEMO` y el canje son locales. Su enlace externo es solo un ejemplo, no un comprobante de Terruá. El registro de experiencias, el canje de beneficios, el pasaporte por botella y Mainnet no forman parte de la prueba de membresía.
