import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import next from "next";

// Use a certificate trusted by the client and issued for LAN_HOST.
const { LAN_HOST: hostname, TLS_CERT, TLS_KEY } = process.env;
if (!hostname || !TLS_CERT || !TLS_KEY) {
  throw new Error("Defina LAN_HOST, TLS_CERT e TLS_KEY antes de iniciar.");
}

const port = Number(process.env.PORT || 3443);
const tls = { cert: readFileSync(TLS_CERT), key: readFileSync(TLS_KEY) };
const app = next({ dev: false, hostname, port });
await app.prepare();
createServer(tls, app.getRequestHandler()).listen(port, hostname, () => {
  console.log(`OcupaTIB Mallorca: https://${hostname}:${port}`);
});
