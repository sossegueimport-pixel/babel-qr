import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(process.cwd(), "src");

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(full)) out.push(full);
  }
  return out;
}

const ALL_FILES = walk(ROOT);
/** Arquivos que o bundle do navegador pode alcançar. */
const CLIENT_REACHABLE = ALL_FILES.filter(
  (f) => !/\.server\.tsx?$/.test(f) && !f.includes(`${join("src", "server")}`),
);

const LITERAL_SECRETS = [
  /sk_live_[A-Za-z0-9]{10,}/,
  /sk_test_[A-Za-z0-9]{10,}/,
  /whsec_[A-Za-z0-9]{10,}/,
  /Client-Id_[A-Za-z0-9]{10,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];

const SERVER_ONLY_ENV = [
  "AZURE_SPEECH_KEY",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "SUPABASE_SERVICE_ROLE_KEY",
  "EFI_CLIENT_SECRET",
];

describe("Teste de segredos", () => {
  it("nenhum segredo literal está commitado no código-fonte", () => {
    const offenders: string[] = [];
    for (const file of ALL_FILES) {
      const src = readFileSync(file, "utf8");
      for (const re of LITERAL_SECRETS) if (re.test(src)) offenders.push(file);
    }
    expect(offenders).toEqual([]);
  });

  it("variáveis privadas só aparecem em módulos server-only", () => {
    const offenders: string[] = [];
    for (const file of CLIENT_REACHABLE) {
      const src = readFileSync(file, "utf8");
      // process.env dentro de handler de server fn é aceitável apenas em *.server.*;
      // aqui garantimos que nomes privados não apareçam em módulos de cliente.
      for (const name of SERVER_ONLY_ENV) {
        if (src.includes(name) && !file.includes("core/errors") && !file.includes("tests")) {
          offenders.push(`${file} :: ${name}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("nenhuma variável VITE_ expõe chave privada", () => {
    const offenders: string[] = [];
    for (const file of ALL_FILES) {
      const src = readFileSync(file, "utf8");
      const matches = src.match(/VITE_[A-Z0-9_]+/g) ?? [];
      for (const m of matches) {
        if (/(SECRET|SERVICE_ROLE|PRIVATE|AZURE_SPEECH_KEY)/.test(m)) offenders.push(`${file} :: ${m}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
