import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { neon } from "@neondatabase/serverless";
import { productRecords, brands, productCategories } from "@/data/catalog";
import { getDealPricing } from "@/data/deals";

export type AdminProduct = {
  id: string;
  name: string;
  nameAr?: string;
  categoryId: string;
  brandId?: string;
  model?: string;
  sku?: string;
  subcategory?: string;
  summary: string;
  description?: string;
  descriptionAr?: string;
  specs: string[];
  specifications: Record<string, string>;
  price?: number;
  isDeal?: boolean;
  dealPrice?: number;
  dealBadge?: string;
  salePrice?: number;
  wholesalePrice?: number;
  priceUnit?: string;
  currency: string;
  contactForPrice: boolean;
  showPrice: boolean;
  status: "published" | "draft";
  featured: boolean;
  stock: number;
  lowStock: number;
  image: string;
  gallery: string[];
  alt: string;
  tags: string[];
  slug: string;
  seoTitle?: string;
  metaDescription?: string;
};

type Store = {
  moraCatalogVersion: number;
  products: AdminProduct[];
  brands: {
    id: string;
    name: string;
    status: "active" | "draft";
    logo?: string;
    website?: string;
  }[];
  categories: {
    id: string;
    label: string;
    slug?: string;
    status: "active" | "draft" | "published";
  }[];
  activity: { id: string; actor: string; action: string; createdAt: string }[];
  settings: {
    companyName: string;
    tagline: string;
    phone: string;
    additionalPhone: string;
    whatsapp: string;
    email: string;
    address: string;
    headOfficeAddress: string;
    logo: string;
    currency: string;
    facebook: string;
    instagram: string;
    linkedin: string;
    youtube: string;
    seoTitle: string;
    seoDescription: string;
  };
};

const DATA_DIR = join(process.cwd(), ".data");
const STORE_FILE = join(DATA_DIR, "reinvent-admin.json");
const DB_KEY = "reinvent-admin";

const sql = process.env["DATABASE_URL"] ? neon(process.env["DATABASE_URL"]) : null;
let tableReady: Promise<unknown> | null = null;

function ensureTable() {
  if (!sql) return Promise.resolve();
  tableReady ??= sql`CREATE TABLE IF NOT EXISTS app_store (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  return tableReady;
}

async function dbRead(): Promise<Partial<Store> | null> {
  if (!sql) return null;
  await ensureTable();
  const rows = await sql`SELECT value FROM app_store WHERE key = ${DB_KEY}`;
  return rows[0] ? (rows[0]["value"] as Partial<Store>) : null;
}

async function dbWrite(store: Store) {
  if (!sql) return;
  await ensureTable();
  await sql`INSERT INTO app_store (key, value, updated_at)
    VALUES (${DB_KEY}, ${JSON.stringify(store)}::jsonb, now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
}
const MORA_CATALOG_VERSION = 1;

export class ProductValidationError extends Error {}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function seedProduct(product: (typeof productRecords)[number], index: number): AdminProduct {
  return {
    id: product.id,
    name: product.name,
    categoryId: product.categoryId,
    ...(product.brandId !== undefined ? { brandId: product.brandId } : {}),
    ...(product.model !== undefined ? { model: product.model } : {}),
    ...(product.sku !== undefined ? { sku: product.sku } : {}),
    ...(product.subcategory !== undefined ? { subcategory: product.subcategory } : {}),
    summary: product.summary,
    specs: product.specs,
    specifications: {},
    ...(product.price !== undefined ? { price: product.price } : {}),
    isDeal: false,
    dealBadge: "DEAL",
    ...(product.priceUnit !== undefined ? { priceUnit: product.priceUnit } : {}),
    currency: "PKR",
    contactForPrice: product.price === undefined,
    showPrice: product.price !== undefined,
    status: "published",
    featured: index < 6,
    stock: product.price === undefined ? 0 : 25,
    lowStock: 5,
    image: "",
    gallery: [],
    alt: product.name,
    tags: [],
    slug: slugify(product.name),
  };
}

function seedStore(): Store {
  mkdirSync(DATA_DIR, { recursive: true });
  const store: Store = {
    moraCatalogVersion: MORA_CATALOG_VERSION,
    products: productRecords.map(seedProduct),
    brands: brands.map((brand) => ({ ...brand, status: "active" as const })),
    categories: productCategories.map((category) => ({
      id: category.id,
      label: category.label,
      status: "active",
    })),
    activity: [],
    settings: {
      companyName: "REINVENT ENERGIES",
      tagline: "Empowering Your Energy Choices",
      phone: "+92-55-3419847",
      additionalPhone: "+92 322 5478991",
      whatsapp: "+923225478991",
      email: "info@reinventenergies.com",
      address: "8 Sutlej Commercial, DC Colony, Gujranwala, Pakistan",
      headOfficeAddress:
        "Plaza #30, Rachna Villas Block, Commercial Zone 1, DHA Gujranwala, Pakistan",
      logo: "/src/assets/logo.jpg",
      currency: "PKR",
      facebook: "",
      instagram: "",
      linkedin: "",
      youtube: "",
      seoTitle: "Reinvent Energies | Premium Solar Solutions in Pakistan",
      seoDescription:
        "Professional solar panel installation, inverter solutions and energy consultation in Pakistan.",
    },
  };
  writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), "utf8");
  return store;
}

function normalizeStore(store: Partial<Store>): Store {
  const defaults = {
    products: productRecords.map((product, index) => seedProduct(product, index)),
    brands: brands.map((brand) => ({ ...brand, status: "active" as const })),
    categories: productCategories.map((category) => ({
      id: category.id,
      label: category.label,
      status: "active" as const,
    })),
    activity: [] as Store["activity"],
    settings: {
      companyName: "REINVENT ENERGIES",
      tagline: "Empowering Your Energy Choices",
      phone: "+92-55-3419847",
      additionalPhone: "+92 322 5478991",
      whatsapp: "+923225478991",
      email: "info@reinventenergies.com",
      address: "8 Sutlej Commercial, DC Colony, Gujranwala, Pakistan",
      headOfficeAddress:
        "Plaza #30, Rachna Villas Block, Commercial Zone 1, DHA Gujranwala, Pakistan",
      logo: "/src/assets/logo.jpg",
      currency: "PKR",
      facebook: "",
      instagram: "",
      linkedin: "",
      youtube: "",
      seoTitle: "Reinvent Energies | Premium Solar Solutions in Pakistan",
      seoDescription:
        "Professional solar panel installation, inverter solutions and energy consultation in Pakistan.",
    },
  };
  const existingProducts = store.products ?? defaults.products;
  const products =
    (store.moraCatalogVersion ?? 0) < MORA_CATALOG_VERSION
      ? [
          ...existingProducts,
          ...defaults.products.filter(
            (product) =>
              product.brandId === "mora" &&
              !existingProducts.some((existing) => existing.id === product.id),
          ),
        ]
      : existingProducts;
  return {
    ...defaults,
    ...store,
    moraCatalogVersion: MORA_CATALOG_VERSION,
    products,
    brands: store.brands ?? defaults.brands,
    categories: store.categories ?? defaults.categories,
    activity: store.activity ?? defaults.activity,
    settings: { ...defaults.settings, ...(store.settings ?? {}) },
  };
}

export async function readStore(): Promise<Store> {
  if (sql) {
    try {
      const stored = await dbRead();
      if (stored) return normalizeStore(stored);
      // First run: save the default data into Neon
      const seeded = normalizeStore({});
      await dbWrite(seeded);
      return seeded;
    } catch (error) {
      console.error("Unable to read admin store from Neon.", error);
      return normalizeStore({});
    }
  }

  // Local development (no DATABASE_URL): use the .data JSON file
  try {
    return normalizeStore(JSON.parse(readFileSync(STORE_FILE, "utf8")) as Partial<Store>);
  } catch {
    return seedStore();
  }
}

export async function writeStore(store: Store) {
  if (sql) {
    await dbWrite(store);
    return;
  }
  mkdirSync(dirname(STORE_FILE), { recursive: true });
  writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), "utf8");
}

export async function saveProduct(input: Partial<AdminProduct>, existingId?: string) {
  const store = await readStore();
  const id = existingId ?? randomUUID();
  const previous = store.products.find((product) => product.id === id);
  const now = new Date();
  const product: AdminProduct = {
    id,
    name: input.name?.trim() || "Untitled product",
    ...(input.nameAr !== undefined ? { nameAr: input.nameAr } : {}),
    categoryId: input.categoryId || "solar-panels",
    ...(input.brandId !== undefined ? { brandId: input.brandId } : {}),
    ...(input.model !== undefined ? { model: input.model } : {}),
    ...(input.sku !== undefined ? { sku: input.sku } : {}),
    ...(input.subcategory !== undefined ? { subcategory: input.subcategory } : {}),
    summary: input.summary?.trim() || "",
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.descriptionAr !== undefined ? { descriptionAr: input.descriptionAr } : {}),
    specs: input.specs ?? previous?.specs ?? [],
    specifications: input.specifications ?? previous?.specifications ?? {},
    ...(input.price !== undefined ? { price: input.price } : {}),
    isDeal: input.isDeal ?? previous?.isDeal ?? false,
    ...(input.dealPrice !== undefined
      ? { dealPrice: input.dealPrice }
      : previous?.dealPrice !== undefined
        ? { dealPrice: previous.dealPrice }
        : {}),
    dealBadge:
      input.dealBadge !== undefined
        ? input.dealBadge.trim() || "DEAL"
        : previous?.dealBadge || "DEAL",
    ...(input.salePrice !== undefined ? { salePrice: input.salePrice } : {}),
    ...(input.wholesalePrice !== undefined ? { wholesalePrice: input.wholesalePrice } : {}),
    ...(input.priceUnit !== undefined ? { priceUnit: input.priceUnit } : {}),
    currency: input.currency || "PKR",
    contactForPrice: input.contactForPrice ?? false,
    showPrice: input.showPrice ?? true,
    status: input.status || "draft",
    featured: input.featured ?? false,
    stock: input.stock ?? 0,
    lowStock: input.lowStock ?? 5,
    image: input.image || "",
    gallery: input.gallery ?? [],
    alt: input.alt || input.name || "Reinvent Energies product",
    tags: input.tags ?? [],
    slug: slugify(input.slug || input.name || id),
  };

  if (product.isDeal && !getDealPricing(product)) {
    throw new ProductValidationError(
      "A deal needs a valid deal price lower than the regular price.",
    );
  }

  if (existingId) {
    store.products = store.products.map((entry) => (entry.id === existingId ? product : entry));
  } else {
    store.products.unshift(product);
  }
  store.activity.unshift({
    id: randomUUID(),
    actor: "Administrator",
    action: `${existingId ? "Updated" : "Created"} product: ${product.name}`,
    createdAt: now.toISOString(),
  });
  await writeStore(store);
  return product;
}
