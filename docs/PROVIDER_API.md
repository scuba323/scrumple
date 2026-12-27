# dApp Provider API (`window.scruple`)

Scrumple injects `window.scruple` into web pages via an MV3 content script (`content.js` → `inpage.js`). All privileged requests are routed through the extension background worker and require explicit user approval in `approve.html`.

## Methods

### `connect()`
Prompts the user to approve the site origin and returns the active wallet address and network.

```js
const { address, network, kind } = await window.scruple.connect();
```

### `getAddress()`
Returns the active wallet address for an already-connected origin (or prompts for connection if not yet approved).

```js
const { address, network, kind } = await window.scruple.getAddress();
```

### `getPublicKey()`
Requires an approved origin. Returns the wallet's 83-byte SQIsign Round-3 public key (hex).

```js
const { publicKey, address, network } = await window.scruple.getPublicKey();
```

### `getNetwork()`
Returns the currently selected network (`"mainnet"`, `"testnet"`, or `"devnet"`) without requiring approval.

```js
const { network } = await window.scruple.getNetwork();
```

### `getNodeInfo()`
Requires an approved origin. Returns chain status from the configured Electrum/RPC server.

```js
const info = await window.scruple.getNodeInfo();
```

### `signMessage(message)`
Always opens a confirmation popup regardless of whether the origin is already connected. Returns a verifiable SQIsign Round-3 signature.

```js
const { address, publicKey, signature, scheme, messageDigest } =
  await window.scruple.signMessage('Sign in to Example');
```

Message signatures are domain-separated from transaction sighashes. For `scheme === 'sqisign-r3-l1-message-v1'`, the signed 32-byte digest is:

```js
digestHex = blake3DomainHash('scrumple-signmessage-v1', utf8Hex(message));
// verify with sqisignVerify(publicKey, digestHex, signature)
```

Legacy proofs with scheme `sqisign-r3-l1` (or missing scheme) signed the raw UTF-8 message bytes and remain verifiable in the wallet's verify UI.

## Events

Subscribe to state updates with `window.scruple.on(event, handler)`:

```js
window.scruple.on('accountsChanged', (addresses) => {
  console.log('Active accounts:', addresses);
});

window.scruple.on('networkChanged', (network) => {
  console.log('Switched network:', network);
});
```

## Integration Notes

- **Origin matching:** Connections are scoped by exact origin and can be revoked anytime in **Settings → Connected Sites**.
- **Network checks:** Always compare `getNetwork()` against your app's expected network before requesting signatures or constructing addresses (`xsl1...`, `txsl1...`, `dxsl1...`).
- **Error handling:** Rejected prompts and locked wallets reject the returned Promise with a descriptive `Error` message.
