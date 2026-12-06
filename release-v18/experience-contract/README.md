# Terrua Experience · Stellar Testnet

One Soroban contract for five synthetic experiences: 1 purchase, 2 tasting, 3 visit, 4 harvest event, 5 referral. No real purchases, identity data, NFTs, asset transfers, bookings or Mainnet operations. A demo participant authorizes their own transaction; this is not authentication by a real vineyard.

State belongs to the tuple (participant address, activity, run). `record` transitions 0 → 1, `redeem` transitions 1 → 2, and `status` reads the current state. The contract refuses unknown activities, duplicate records, redemption before recording and duplicate redemption. Recorded and Redeemed events expose only the test address, activity number and run. Testnet history can reset.

## Reproduce on Testnet

Use Rust 1.91.1 and Node 24. From this directory:

```sh
rustup target add wasm32v1-none --toolchain 1.91.1
cargo +1.91.1 build --locked --release --target wasm32v1-none
npm ci --ignore-scripts
node scripts/deploy-and-prove.mjs target/wasm32v1-none/release/terrua_experience.wasm ./evidence.json --stellar-testnet
```

This creates a fresh, temporary account in memory, requests test funds from Stellar Friendbot, checks the Testnet passphrase, and deploys a new contract. It confirms two transactions for each activity via RPC and checks by Soroban simulation that a second redemption returns contract error 4. No secret goes into the website or the evidence file. The public UI bundles only the specific deployment ID and confirmed hashes in `dist/simulacion/testnet-data.mjs`.

The browser can open recorded examples without a wallet. To submit new transactions, it uses a user's Freighter Testnet account, prompts for signature, and only displays completed transaction links after Testnet RPC success. The local mode is independent and its receipts are never sent to Stellar.
