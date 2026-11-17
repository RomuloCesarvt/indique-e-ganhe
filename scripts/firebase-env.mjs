#!/usr/bin/env node
/**
 * Coloca as credenciais do Firebase nas variáveis de ambiente da Vercel
 * (produção), sem copiar nada à mão e sem imprimir nenhum valor.
 *
 * Uso:
 *   node scripts/firebase-env.mjs <chave-de-servico.json> <config-web.txt> [--dry]
 *
 *  - chave-de-servico.json: o JSON baixado em Firebase > Configurações do
 *    projeto > Contas de serviço > Gerar nova chave privada;
 *  - config-web.txt: um arquivo de texto com o trecho `firebaseConfig` que o
 *    Firebase mostra ao registrar o app Web (serve JSON ou objeto JavaScript);
 *  - --dry: só confere os arquivos e mostra quais variáveis seriam gravadas.
 *
 * Os valores seguem para a CLI da Vercel pela entrada padrão, nunca por
 * argumento de linha de comando. A chave privada é gravada como segredo.
 */
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const [serviceFile, webFile] = args.filter((arg) => !arg.startsWith("--"));

function die(message) {
  console.error(`\nErro: ${message}\n`);
  process.exit(1);
}

if (!serviceFile || !webFile) {
  die("Uso: node scripts/firebase-env.mjs <chave-de-servico.json> <config-web.txt> [--dry]");
}

let service;
try {
  service = JSON.parse(readFileSync(serviceFile, "utf8"));
} catch {
  die(`Não consegui ler "${serviceFile}" como JSON. É o arquivo baixado em Contas de serviço?`);
}

let webText;
try {
  webText = readFileSync(webFile, "utf8");
} catch {
  die(`Não consegui abrir "${webFile}".`);
}

/** Lê `chave: "valor"` ou `"chave": "valor"` de um trecho JSON ou de um objeto JavaScript. */
function pick(key) {
  const match = webText.match(new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']+)["']`));
  return match ? match[1].trim() : "";
}

const vars = {
  NEXT_PUBLIC_FIREBASE_API_KEY: pick("apiKey"),
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: pick("authDomain"),
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: pick("projectId"),
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: pick("storageBucket"),
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: pick("messagingSenderId"),
  NEXT_PUBLIC_FIREBASE_APP_ID: pick("appId"),
  FIREBASE_CLIENT_EMAIL: service.client_email ?? "",
  FIREBASE_PRIVATE_KEY: service.private_key ?? "",
};

const missing = Object.entries(vars).filter(([, value]) => !value).map(([name]) => name);
if (missing.length) die(`Faltam estes valores nos arquivos: ${missing.join(", ")}`);

if (!vars.FIREBASE_PRIVATE_KEY.includes("BEGIN PRIVATE KEY")) {
  die("A chave privada não parece válida. Use o JSON baixado em Contas de serviço.");
}
if (service.project_id && service.project_id !== vars.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
  die(
    `A chave de serviço é do projeto "${service.project_id}", mas a config web é do projeto ` +
      `"${vars.NEXT_PUBLIC_FIREBASE_PROJECT_ID}". Os dois precisam ser do mesmo projeto Firebase.`,
  );
}

console.log(`Projeto Firebase: ${vars.NEXT_PUBLIC_FIREBASE_PROJECT_ID}`);
console.log("Variáveis a gravar na Vercel (produção):");
for (const name of Object.keys(vars)) console.log(`  - ${name}`);

if (dry) {
  console.log("\nModo --dry: nada foi enviado. Tudo certo com os arquivos.");
  process.exit(0);
}

let failed = 0;
for (const [name, value] of Object.entries(vars)) {
  const secret = name === "FIREBASE_PRIVATE_KEY";
  const result = spawnSync(
    "npx",
    ["--yes", "vercel", "env", "add", name, "--environment", "production", "--force", "--yes", secret ? "--sensitive" : "--no-sensitive"],
    { input: value, encoding: "utf8", shell: process.platform === "win32" },
  );
  if (result.status === 0) {
    console.log(`  ok  ${name}`);
  } else {
    failed += 1;
    console.log(`  ERRO  ${name}: ${(result.stderr || result.stdout || "").trim().split("\n").pop()}`);
  }
}

if (failed) die(`${failed} variável(is) não foram gravadas.`);
console.log("\nPronto. Agora é preciso um novo deploy: as variáveis NEXT_PUBLIC_ entram na compilação.");
console.log("Apague o JSON da chave de serviço do seu computador depois de usar.");
