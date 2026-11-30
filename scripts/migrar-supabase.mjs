#!/usr/bin/env node
/**
 * Leva o banco atual (Neon) para um projeto Supabase.
 *
 * Uso:
 *   node scripts/migrar-supabase.mjs              só confere e mostra o que faria
 *   node scripts/migrar-supabase.mjs --executar   cria as tabelas, protege e copia
 *
 * Arquivos lidos (nenhum vai para o Git e nenhum valor é impresso):
 *   .env.local      DATABASE_URL_UNPOOLED = banco de ORIGEM (o atual)
 *   .env.supabase   DATABASE_URL_UNPOOLED = banco de DESTINO (Supabase, porta 5432)
 *
 * A origem só é lida. O destino precisa estar vazio, e a cópia é feita numa
 * única transação: ou vai tudo, ou nada.
 */
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { Prisma, PrismaClient } from "@prisma/client";

const execute = process.argv.includes("--executar");

function die(message) {
  console.error(`\nErro: ${message}\n`);
  process.exit(1);
}

function readEnv(file) {
  if (!existsSync(file)) return {};
  const values = {};
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (match) values[match[1]] = match[2];
  }
  return values;
}

const source = readEnv(".env.local").DATABASE_URL_UNPOOLED;
const target = readEnv(".env.supabase").DATABASE_URL_UNPOOLED;

if (!source) die("falta DATABASE_URL_UNPOOLED no .env.local (banco de origem).");
if (!target) die("falta o arquivo .env.supabase com DATABASE_URL_UNPOOLED (veja MIGRACAO-SUPABASE.md).");

const host = (url) => {
  try {
    return new URL(url).host;
  } catch {
    return die("endereço de banco inválido. Se a senha tem caracteres especiais, codifique-os (ex.: @ vira %40).");
  }
};
if (host(source) === host(target)) die("origem e destino são o mesmo servidor.");
console.log(`Origem : ${host(source)}`);
console.log(`Destino: ${host(target)}`);

/** Tabelas em ordem: primeiro as que não dependem de nenhuma outra. */
function orderedModels() {
  const models = Prisma.dmmf.datamodel.models;
  const done = new Set();
  const ordered = [];
  const visit = (model) => {
    if (done.has(model.name)) return;
    done.add(model.name);
    for (const field of model.fields) {
      if (field.kind === "object" && field.relationFromFields?.length && field.type !== model.name) {
        visit(models.find((other) => other.name === field.type));
      }
    }
    ordered.push(model.name);
  };
  models.forEach(visit);
  return ordered;
}

const delegate = (client, model) => client[model[0].toLowerCase() + model.slice(1)];

/** Contagem que devolve null quando a tabela ainda não existe. */
async function count(client, model) {
  try {
    return await delegate(client, model).count();
  } catch (error) {
    if (error.code === "P2021") return null;
    throw error;
  }
}

function prismaCli(args) {
  const result = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", ...args], {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: target, DATABASE_URL_UNPOOLED: target },
  });
  if (result.status !== 0) die(`o comando "prisma ${args.join(" ")}" falhou.`);
}

const from = new PrismaClient({ datasourceUrl: source });
const to = new PrismaClient({ datasourceUrl: target });

try {
  const models = orderedModels();
  console.log("\nTabela            origem   destino");
  let targetRows = 0;
  for (const model of models) {
    const [a, b] = [await count(from, model), await count(to, model)];
    if (a === null) die(`a tabela ${model} não existe na origem. Rode "npx prisma db push" nela antes.`);
    targetRows += b ?? 0;
    console.log(`${model.padEnd(16)} ${String(a).padStart(7)}   ${b === null ? "(não existe)" : b}`);
  }

  if (targetRows > 0) die("o destino já tem dados. Use um projeto novo, para não misturar nem duplicar.");

  if (!execute) {
    console.log("\nNada foi alterado. Para migrar de verdade: node scripts/migrar-supabase.mjs --executar");
  } else {
    console.log("\n1/3 Criando as tabelas no destino...");
    prismaCli(["db", "push", "--skip-generate"]);
    console.log("2/3 Fechando a API pública (RLS)...");
    prismaCli(["db", "execute", "--file", "prisma/supabase-rls.sql", "--schema", "prisma/schema.prisma"]);

    console.log("3/3 Copiando os dados...");
    const data = [];
    for (const model of models) data.push([model, await delegate(from, model).findMany()]);

    await to.$transaction(
      async (tx) => {
        for (const [model, rows] of data) {
          for (let i = 0; i < rows.length; i += 500) {
            await delegate(tx, model).createMany({ data: rows.slice(i, i + 500) });
          }
          console.log(`   ${model}: ${rows.length}`);
        }
      },
      { timeout: 10 * 60 * 1000, maxWait: 30_000 },
    );

    for (const [model, rows] of data) {
      const total = await count(to, model);
      if (total !== rows.length) die(`conferência falhou em ${model}: ${total} de ${rows.length}.`);
    }
    console.log("\nPronto: todas as contagens conferem. Siga o passo das variáveis em MIGRACAO-SUPABASE.md.");
  }
} finally {
  await from.$disconnect();
  await to.$disconnect();
}
