// Prova de segurança pós-deploy (sem Efí). Uso no Cloud Shell:
//   GATEWAY_URL=https://... GATEWAY_HMAC_SECRET=$(gcloud secrets versions access latest --secret=GATEWAY_HMAC_SECRET) node gateway/verify-deploy.mjs
// Nunca imprime o segredo.
import { createHash, createHmac, randomUUID } from "node:crypto";

const url = process.env.GATEWAY_URL?.replace(/\/$/, "");
const secret = process.env.GATEWAY_HMAC_SECRET ?? "";
if (!url?.startsWith("https://") || secret.length < 32) {
  console.error("Defina GATEWAY_URL (https) e GATEWAY_HMAC_SECRET");
  process.exit(1);
}
const sign = (method, path, body, ts, id, key = secret) =>
  createHmac("sha256", key)
    .update([method, path, ts, id, createHash("sha256").update(body).digest("hex")].join("\n"))
    .digest("hex");
const headers = (method, path, opts = {}) => {
  const ts = String(opts.ts ?? Date.now());
  const id = opts.id ?? randomUUID();
  return {
    "x-tt-timestamp": ts,
    "x-tt-request-id": id,
    "x-tt-signature": sign(method, path, "", ts, id, opts.key),
  };
};
const H = "/v1/health";
const results = [];
const check = async (name, init, expectOk) => {
  const r = await fetch(url + H, init);
  const body = await r.json().catch(() => ({}));
  const pass = expectOk ? r.status === 200 : r.status === 401 || r.status === 403;
  results.push(`${name}: ${pass ? (expectOk ? "PASS" : "DENIED") : `FAIL (${r.status})`}`);
  return body;
};

results.push(`Cloud Run HTTPS: ${url.startsWith("https://") ? "PASS" : "FAIL"}`);
const health = await check("Healthcheck", { headers: headers("GET", H) }, true);
await check("Browser direto", { headers: { ...headers("GET", H), Origin: "https://example.com" } }, false);
await check("Sem assinatura", {}, false);
await check("Assinatura inválida", { headers: headers("GET", H, { key: "x".repeat(40) }) }, false);
const replayId = randomUUID();
const ts = Date.now();
await fetch(url + H, { headers: headers("GET", H, { id: replayId, ts }) });
await check("Replay", { headers: headers("GET", H, { id: replayId, ts }) }, false);
results.push(
  `Produção Efí: ${health.environment === "homologation" ? "DENIED (gateway fixo em homologação)" : "FAIL"}`,
);
results.push(`Credenciais: ${health.credentialsConfigured ? "CONFIGURED" : "NOT CONFIGURED"}`);
results.push(`Certificado: ${health.certificateLoaded ? "CONFIGURED" : "NOT CONFIGURED"}`);
console.log(results.join("\n"));
