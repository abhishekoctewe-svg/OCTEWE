import { catalogPathParts, isCompleteCatalogPath, type CategoryPath } from "./catalog-categories";
import { apparelSizes, fieldMaxLength, productFields } from "./catalog-fields";

export const maxCatalogCount = 20;
export type CatalogProduct = Record<string, unknown>;

export type CatalogResult = {
  catalogNumber: number;
  title: string;
  description: string;
  keywords: string[];
  product: CatalogProduct;
  attributes: Record<string, string>;
};

export function productName(product: CatalogProduct) {
  const name = product.productName ?? product.title ?? product.name;
  return typeof name === "string" ? name.trim() : "";
}

export function catalogPathFromProduct(product: CatalogProduct): CategoryPath {
  return {
    category: typeof product.category === "string" ? product.category as CategoryPath["category"] : "",
    subCategory: typeof product.subCategory === "string" ? product.subCategory : "",
    leafCategory: typeof product.leafCategory === "string" ? product.leafCategory : "",
    selectedProduct: typeof (product.selectedProduct ?? product.selectedCategory) === "string"
      ? String(product.selectedProduct ?? product.selectedCategory) : "",
  };
}

export function catalogSizes(product: CatalogProduct) {
  if (typeof product.sizes !== "string") return [];
  const selected = new Set(product.sizes.split(",").map((size) => size.trim()));
  return apparelSizes.filter((size) => selected.has(size));
}

export function validateCatalogProduct(product: CatalogProduct) {
  const name = productName(product);
  if (!name || name.length > fieldMaxLength("productName")) return "Enter a product name of up to 120 characters.";
  const path = catalogPathFromProduct(product);
  if (product.selectedProduct !== undefined && !isCompleteCatalogPath(path)) return "Choose a complete product category.";
  const sizes = catalogSizes(product);
  if (typeof product.sizes === "string" && product.sizes && product.sizes.split(",").length !== sizes.length) return "Choose valid product sizes.";
  for (const field of productFields(path, sizes)) {
    const value = product[field.id];
    if (value === undefined || value === "") continue;
    if (typeof value !== "string" && typeof value !== "number") return "Enter a valid value for " + field.label + ".";
    const text = String(value).trim();
    if (text.length > fieldMaxLength(field.id)) return field.label + " is too long.";
    if (field.options && text) {
      const selected = field.type === "multiselect" ? text.split(", ") : [text];
      if (selected.some((option) => !field.options?.includes(option))) return "Choose a supported option for " + field.label + ".";
    }
    if (field.type === "number" && text) {
      const amount = Number(text);
      const integer = field.id === "netQuantity" || field.id === "packSize" || field.id === "numberOfPockets" || field.id.startsWith("inventory_");
      if (!/^\d+(?:\.\d+)?$/.test(text) || !Number.isFinite(amount) || (integer && !Number.isSafeInteger(amount)) ||
          (["netQuantity", "packSize", "netWeight"].includes(field.id) && amount <= 0) ||
          (field.id === "gst" && amount > 100)) return "Enter a valid " + field.label.toLowerCase() + ".";
    }
  }
  return "";
}

export function catalogFacts(product: CatalogProduct) {
  const path = catalogPathFromProduct(product);
  const sizes = catalogSizes(product);
  const lookup = (id: string) => {
    const v = product[id];
    return typeof v === "string" || typeof v === "number" ? String(v).trim() : "";
  };
  const fields = productFields(path, sizes).flatMap(({ id, label }) => {
    const value = id === "productName" ? productName(product) : lookup(id);
    return value ? [{ id, label, value }] : [];
  });
  if (sizes.length) fields.push({ id: "sizes", label: "Available sizes", value: sizes.join(", ") });
  const trail = isCompleteCatalogPath(path) ? catalogPathParts(path) : [path.category, path.subCategory, path.leafCategory].filter(Boolean);
  if (trail.length) fields.push({ id: "categoryPath", label: "Category", value: trail.join(" / ") });
  return fields;
}

const publicFacts = new Set([
  "brand", "color", "genericName", "netWeight", "netQuantity", "includedComponents", "countryOfOrigin", "fabric",
  "fit", "pattern", "closure", "numberOfPockets", "sleeveLength", "neck", "shoeSize", "upperMaterial", "material",
  "plating", "occasion", "bagMaterial", "watchType", "strapMaterial", "packSize", "usage", "connectivity",
  "compatibility", "warranty", "ageGroup", "sportType", "form", "skinType", "sizes",
]);

function orderedGroups<T>(values: T[]) {
  return [
    ...values.map((v) => [v]),
    ...values.flatMap((v, i) => values.slice(i + 1).flatMap((w) => [[v, w], [w, v]])),
  ];
}

export function buildCatalogChoices(product: CatalogProduct) {
  const facts = catalogFacts(product);
  const name = productName(product);
  const notes = facts.find(({ id }) => id === "description")?.value;
  const path = catalogPathFromProduct(product);
  const trail = catalogPathParts(path);
  const factualContent = facts.filter(({ id }) => publicFacts.has(id));
  const distinct = (values: string[]) => [...new Set(values.filter(Boolean))];
  const nameKey = name.toLowerCase();
  const qualifiers = distinct([
    ...factualContent.filter(({ id }) => ["brand", "color", "genericName", "fabric", "upperMaterial", "material", "pattern", "connectivity"].includes(id)).map(({ value }) => value),
    ...trail.slice(1).reverse(),
  ]).filter((value) => value.length <= 45 && !nameKey.includes(value.toLowerCase())).slice(0, 7);

  const titles = distinct([
    name, ...orderedGroups(qualifiers).map((group) => [name, ...group].join(" · ")),
  ]).filter((value) => value.length <= 180).slice(0, 50);

  const sentences = [
    ...factualContent.map(({ label, value }) => ({ label, text: label + ": " + value })),
    ...trail.slice(1).reverse().map((value) => ({ label: value, text: "Product category: " + value })),
  ].slice(0, 8);
  const descriptionOptions = [[], ...orderedGroups(sentences)];
  const seen = new Set<string>();
  const descriptions = descriptionOptions.flatMap((group) => {
    const value = [name, ...group.map((entry) => entry.text), ...(notes ? [notes] : [])].join("\n");
    if (seen.has(value) || value.length > 2200) return [];
    seen.add(value);
    return [{ labels: group.map((entry) => entry.label), value }];
  }).slice(0, 60);

  const productType = path.selectedProduct || path.leafCategory || name;
  const combine = (left: string, right: string) => right.toLowerCase().includes(left.toLowerCase())
    ? right : left.toLowerCase().includes(right.toLowerCase()) ? left : left + " " + right;
  const variants = distinct([
    ...trail.slice(1).reverse(),
    ...qualifiers.map((value) => combine(value, productType)),
    ...qualifiers.map((value) => combine(name, value)),
  ]).filter((value) => value.length <= 160 && value.toLowerCase() !== nameKey).slice(0, 12);
  const keywordGroups = [[name, ...variants.slice(0, 2)], ...orderedGroups(variants).map((values) => [name, ...values])];
  const keywordKeys = new Set<string>();
  const keywords = keywordGroups.filter((values) => {
    const key = values.map((value) => value.toLowerCase()).sort().join("\0");
    if (keywordKeys.has(key)) return false;
    keywordKeys.add(key);
    return true;
  }).slice(0, 50);

  return { titles, descriptions, keywords, maxCount: Math.min(maxCatalogCount, titles.length, descriptions.length, keywords.length) };
}

export function resolveCatalogPlan(raw: unknown, product: CatalogProduct, choices: ReturnType<typeof buildCatalogChoices>, count: number) {
  if (!raw || typeof raw !== "object" || !("catalogs" in raw) || !Array.isArray(raw.catalogs) || raw.catalogs.length !== count) return null;
  const used = { title: new Set<number>(), description: new Set<number>(), keywords: new Set<number>() };
  const attributes = Object.fromEntries(catalogFacts(product).filter(({ id }) => !["description", "categoryPath"].includes(id)).map(({ id, value }) => [id, value]));
  const catalogs: CatalogResult[] = [];

  for (const entry of raw.catalogs) {
    if (!entry || typeof entry !== "object") return null;
    const { title, description, keywords } = entry;
    if (typeof title !== "number" || typeof description !== "number" || typeof keywords !== "number" ||
        !Number.isSafeInteger(title) || !Number.isSafeInteger(description) || !Number.isSafeInteger(keywords) ||
        !choices.titles[title] || !choices.descriptions[description] || !choices.keywords[keywords] ||
        used.title.has(title) || used.description.has(description) || used.keywords.has(keywords)) return null;
    used.title.add(title);
    used.description.add(description);
    used.keywords.add(keywords);
    catalogs.push({
      catalogNumber: catalogs.length + 1,
      product, attributes,
      title: choices.titles[title],
      description: choices.descriptions[description].value,
      keywords: choices.keywords[keywords],
    });
  }
  return catalogs;
}

export function catalogCsv(catalogs: CatalogResult[]) {
  const fields = new Map<string, string>();
  for (const { product } of catalogs) {
    for (const { id, label } of catalogFacts(product)) if (!fields.has(id)) fields.set(id, label === "Product notes" ? "Seller product notes" : label);
  }
  const csvCell = (value: string) => {
    const escaped = /^\s*[=+@＝＋－＠-]|^[\t\r\n]/.test(value) ? "'" + value : value;
    return '"' + escaped.replaceAll('"', '""') + '"';
  };
  const rows = [
    ["Catalog number", "Title", "Description", "SEO keywords", ...fields.values()],
    ...catalogs.map(({ catalogNumber, title, description, keywords, product }) => {
      const facts = new Map(catalogFacts(product).map(({ id, value }) => [id, value]));
      return [String(catalogNumber), title, description, keywords.join(", "), ...Array.from(fields.keys(), (id) => facts.get(id) || "")];
    }),
  ];
  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
