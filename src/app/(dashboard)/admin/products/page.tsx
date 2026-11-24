import type { Metadata } from "next";
import Link from "next/link";
import { readdirSync } from "node:fs";
import path from "node:path";
import { Package } from "lucide-react";
import prisma from "@/lib/prisma";
import { parseHighlights, productStage, PRODUCT_STAGE, PRODUCT_STAGE_KEYS } from "@/lib/domain";
import {
  Badge,
  Card,
  EmptyState,
  Field,
  PageHeader, Section,
} from "@/components/ui/primitives";
import { FormPanel } from "@/components/ui/FormPanel";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { ProductCover } from "@/components/brand";
import { createProduct, deleteProduct, updateProduct } from "./actions";

export const metadata: Metadata = { title: "Empreendimentos" };

/** Fotos disponíveis em `public/empreendimentos` — basta soltar o arquivo lá. */
function listCoverImages() {
  try {
    return readdirSync(path.join(process.cwd(), "public", "empreendimentos"))
      .filter((file) => /\.(jpe?g|png|webp)$/i.test(file))
      .map((file) => `/empreendimentos/${file}`);
  } catch {
    return [];
  }
}

/** Campos de vitrine, usados tanto no cadastro quanto na edição. */
function ShowcaseFields({
  images,
  defaults,
}: {
  images: string[];
  defaults?: {
    stage?: string;
    lotSizeM2?: number | null;
    tagline?: string | null;
    coverImage?: string | null;
    highlights?: string | null;
  };
}) {
  return (
    <>
      <Field label="Fase">
        <select name="stage" className="field" defaultValue={defaults?.stage ?? "LANCAMENTO"}>
          {PRODUCT_STAGE_KEYS.map((key) => (
            <option key={key} value={key}>
              {PRODUCT_STAGE[key].label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Lotes a partir de (m²)">
        <input
          type="number"
          name="lotSizeM2"
          min={1}
          className="field"
          placeholder="200"
          defaultValue={defaults?.lotSizeM2 ?? undefined}
        />
      </Field>
      <Field
        label="Frase de vitrine"
        hint="Aparece na landing page e nos cartões."
        className="sm:col-span-2"
      >
        <input
          type="text"
          name="tagline"
          className="field"
          placeholder="Um território para quem enxerga mais longe"
          defaultValue={defaults?.tagline ?? ""}
        />
      </Field>
      <Field
        label="Foto de capa"
        hint="Coloque novas imagens em public/empreendimentos. Sem foto, usamos uma capa verde da marca."
      >
        <select name="coverImage" className="field" defaultValue={defaults?.coverImage ?? ""}>
          <option value="">Sem foto (capa da marca)</option>
          {images.map((image) => (
            <option key={image} value={image}>
              {image.replace("/empreendimentos/", "")}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Diferenciais" hint="Um por linha.">
        <textarea
          name="highlights"
          rows={3}
          className="field"
          placeholder={"Lotes a partir de 200 m²\nClube com piscina"}
          defaultValue={parseHighlights(defaults?.highlights).join("\n")}
        />
      </Field>
    </>
  );
}

export default async function ProductsPage() {
  const [products, plazas] = await Promise.all([
    prisma.product.findMany({
      include: {
        plaza: true,
        _count: { select: { campaigns: true } },
        campaigns: { select: { _count: { select: { leads: true } } } },
      },
      orderBy: [{ plaza: { name: "asc" } }, { name: "asc" }],
    }),
    prisma.plaza.findMany({ orderBy: { name: "asc" } }),
  ]);
  const images = listCoverImages();

  return (
    <>
      <PageHeader
        eyebrow="Vitrine"
        title="Empreendimentos"
        description="Os loteamentos divulgados no Indique e Ganhe. A fase, a foto e os diferenciais cadastrados aqui aparecem nas landing pages e no painel dos corretores."
      />

      {plazas.length === 0 ? (
        <Card className="mb-6">
          <EmptyState
            icon={<Package className="h-5 w-5" />}
            title="Cadastre uma praça primeiro"
            description="Todo empreendimento precisa estar ligado a uma cidade."
            action={
              <Link href="/admin/plazas" className="text-sm font-semibold text-forest-700 hover:underline">
                Ir para Praças
              </Link>
            }
          />
        </Card>
      ) : (
        <FormPanel
          title="Novo empreendimento"
          description="Só nome e praça são obrigatórios. O resto deixa a vitrine mais bonita."
          submitLabel="Cadastrar empreendimento"
          pendingLabel="Cadastrando..."
          action={createProduct}
        >
          <Field label="Nome do empreendimento">
            <input type="text" name="name" className="field" placeholder="Reserva dos Ramos" required />
          </Field>
          <Field label="Praça">
            <select name="plazaId" className="field" required>
              <option value="">Selecione</option>
              {plazas.map((plaza) => (
                <option key={plaza.id} value={plaza.id}>
                  {plaza.name}
                </option>
              ))}
            </select>
          </Field>
          <ShowcaseFields images={images} />
        </FormPanel>
      )}

      <Section
        icon={<Package className="h-4 w-4" strokeWidth={1.9} />}
        title={`${products.length} ${products.length === 1 ? "empreendimento" : "empreendimentos"}`}
        description="O que aparece na vitrine, com a fase de cada loteamento."
      >
      {products.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Package className="h-5 w-5" />}
            title="Nenhum empreendimento cadastrado"
            description="Cadastre o loteamento para poder criar campanhas de indicação para ele."
          />
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => {
            const stage = productStage(product.stage);
            const leadCount = product.campaigns.reduce((sum, campaign) => sum + campaign._count.leads, 0);
            const highlights = parseHighlights(product.highlights);
            return (
              <Card key={product.id} className="flex flex-col">
                <ProductCover
                  image={product.coverImage}
                  name={product.name}
                  sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
                  className="aspect-[16/10]"
                >
                  <div className="flex h-full flex-col justify-between p-4">
                    <div className="flex gap-2">
                      <Badge tone={stage.tone}>{stage.label}</Badge>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/75">
                        {product.plaza.name}
                        {product.lotSizeM2 ? ` · ${product.lotSizeM2} m²` : ""}
                      </p>
                      <h3 className="font-display text-2xl text-white">{product.name}</h3>
                    </div>
                  </div>
                </ProductCover>

                <div className="flex flex-1 flex-col gap-3 p-5">
                  {product.tagline && <p className="text-sm text-ink-600">{product.tagline}.</p>}
                  {highlights.length > 0 && (
                    <ul className="space-y-1 text-xs text-ink-500">
                      {highlights.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  )}
                  <p className="text-xs text-ink-400">
                    {product._count.campaigns}{" "}
                    {product._count.campaigns === 1 ? "campanha" : "campanhas"}
                  </p>

                  <details className="group mt-auto">
                    <summary className="cursor-pointer text-sm font-semibold text-forest-700 hover:text-forest-900">
                      Editar vitrine
                    </summary>
                    <form action={updateProduct} className="mt-4 grid gap-4">
                      <input type="hidden" name="id" value={product.id} />
                      <ShowcaseFields images={images} defaults={product} />
                      <SubmitButton size="sm">Salvar vitrine</SubmitButton>
                    </form>
                  </details>

                  {leadCount > 0 ? (
                    <p className="border-t border-ink-100 pt-3 text-xs text-ink-500">
                      Não pode ser excluído: tem {leadCount} {leadCount === 1 ? "indicação" : "indicações"}{" "}
                      registradas. Para tirar da vitrine, mude a fase para &quot;Entregue&quot; ou encerre as campanhas.
                    </p>
                  ) : (
                    <form action={deleteProduct} className="border-t border-ink-100 pt-3">
                      <input type="hidden" name="id" value={product.id} />
                      <SubmitButton
                        variant="danger"
                        size="sm"
                        pendingLabel="Excluindo..."
                        confirm={
                          product._count.campaigns > 0
                            ? `Excluir "${product.name}"? As ${product._count.campaigns} campanhas deste empreendimento também serão apagadas.`
                            : `Excluir "${product.name}"?`
                        }
                      >
                        Excluir
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
      </Section>
    </>
  );
}
