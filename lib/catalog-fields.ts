import type { CategoryPath } from "./catalog-categories";
import { getCategoryFields, type CatalogField } from "./catalog-schema";

const text = (id: string, label: string): CatalogField => ({ id, label, type: "text", required: false });
const number = (id: string, label: string): CatalogField => ({ id, label, type: "number", required: false });

export const baseFields: CatalogField[] = [
  { ...text("productName", "Product name"), required: true },
  text("brand", "Brand"),
  text("color", "Color"),
  text("genericName", "Generic product name"),
  number("netWeight", "Net weight (g)"),
  number("netQuantity", "Pack quantity"),
  text("includedComponents", "Included components"),
  text("countryOfOrigin", "Country of origin"),
  { ...text("description", "Product notes"), type: "textarea" },
];

export const labelingFields = [
  text("styleCode", "Style code / Product ID"), text("hsnCode", "HSN code"), number("gst", "GST (%)"),
  ...["manufacturer", "packer", "importer"].flatMap((role) => {
    const name = role[0].toUpperCase() + role.slice(1);
    return [text(role + "Name", name + " name"), text(role + "Address", name + " address"), text(role + "Pincode", name + " postal code")];
  }),
];

export const apparelSizes = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL", "4XL", "5XL", "6XL", "7XL", "Free Size"];

function apparelKind({ category, subCategory, leafCategory }: CategoryPath) {
  if (category === "Men Fashion" && subCategory === "Mens Clothing") {
    if (leafCategory === "Mens Unstitched Fabric") return "fabric";
    return ["Mens Topwear", "Mens Winterwear"].includes(leafCategory) ? "top" : "apparel";
  }
  if (category === "Women Fashion" && subCategory === "Women Clothing") {
    if (leafCategory === "Sarees") return "fabric";
    return ["Kurtis", "Tops", "Dresses"].includes(leafCategory) ? "top" : "apparel";
  }
  if (category === "Kids & Toys" && subCategory === "Kids Clothing") return "apparel";
  if (category === "Sports & Fitness" && subCategory === "Sportswear") return "apparel";
  return null;
}

export function hasApparelSizes(path: CategoryPath) {
  const kind = apparelKind(path);
  return kind === "top" || kind === "apparel";
}

export function sizeFields(path: CategoryPath) {
  const standard = [number("price", "Selling price"), number("returnPrice", "Return price"), number("mrp", "MRP"), number("inventory", "Inventory"), text("sku", "SKU")];
  return apparelKind(path) === "top"
    ? [...standard, number("chest", "Chest (in)"), number("length", "Length (in)"), number("shoulder", "Shoulder (in)")]
    : standard;
}

const selectSchemaFields = (id: string, fields: string[], subcategory?: string) => {
  const available = getCategoryFields(id, subcategory);
  return fields.flatMap((name) => {
    const field = available.find((entry) => entry.id === name);
    if (!field) return [];
    return [{ ...field, required: false }];
  });
};

export function categoryFields(path: CategoryPath): CatalogField[] {
  const { category, subCategory, leafCategory, selectedProduct } = path;
  const apparel = apparelKind(path);
  if (apparel) {
    const schemaId = category === "Women Fashion" ? "women-fashion" : category === "Kids & Toys" ? "kids" : "men-fashion";
    const fields = selectSchemaFields(schemaId, ["fabric", "pattern", ...(apparel === "fabric" ? [] : ["fit"])])
      .map((field) => field.id === "fit" ? { ...field, id: "fitShape", label: "Fit / Shape" } : field);
    if (apparel === "fabric") return fields;
    const garment = selectedProduct || leafCategory;
    const neck = /t-shirt|^shirt$|^kurtis$/i.test(garment);
    return [
      ...fields,
      text("closure", "Closure"),
      number("numberOfPockets", "Number of pockets"),
      ...(neck ? selectSchemaFields(schemaId, ["sleeveLength", "neckType"], garment)
        .map((field) => field.id === "neckType" ? { ...field, id: "neck" } : field) : []),
    ];
  }
  if (subCategory === "Footwear" && leafCategory !== "Shoe Accessories") {
    return selectSchemaFields("footwear", ["shoeSize", "upperMaterial"])
      .map((field) => field.id === "shoeSize" ? text(field.id, "Shoe size and sizing system") : field);
  }
  if (leafCategory === "Jewellery") return selectSchemaFields("jewellery", ["material", "plating", "occasion"]);
  if (leafCategory === "Bags") return selectSchemaFields("bags-luggage", ["bagMaterial"]);
  if (leafCategory === "Watches") return selectSchemaFields("watches", ["watchType", "strapMaterial"]);
  if (category === "Home & Living") {
    const schemaId = subCategory === "Kitchen" ? "home-kitchen" : "home-decor";
    return selectSchemaFields(schemaId, ["material", "packSize", "usage"]);
  }
  if (category === "Consumer Electronics") {
    return selectSchemaFields("electronics", ["connectivity", "compatibility", "warranty"]);
  }
  if (category === "Mobiles & Tablets") {
    return selectSchemaFields("mobile-accessories", subCategory === "Accessories"
      ? ["compatibility", "warranty"] : ["connectivity", "warranty"]);
  }
  if (category === "Kids & Toys" && subCategory === "Toys") {
    return selectSchemaFields("toys-games", ["ageGroup"]);
  }
  if (category === "Sports & Fitness" && subCategory === "Fitness") {
    return selectSchemaFields("sports-fitness", ["sportType"]);
  }
  if ((category === "Beauty & Personal Care" || subCategory === "Personal Care") &&
      ["Makeup", "Fragrances", "Skin Care", "Hair Care", "Bath & Body"].includes(leafCategory)) {
    return selectSchemaFields("beauty-personal-care", leafCategory === "Skin Care" ? ["form", "skinType"] : ["form"]);
  }
  return [];
}

export function fieldMaxLength(id: string) {
  return id === "description" ? 1400 : id === "productName" ? 120 : 240;
}

export function productFields(path: CategoryPath, sizes: string[] = []) {
  return [
    ...baseFields, ...categoryFields(path), ...labelingFields,
    ...(hasApparelSizes(path) ? sizes.flatMap((size) =>
      sizeFields(path).map((item) => ({ ...item, id: item.id + "_" + size, label: item.label + " (" + size + ")" })),
    ) : []),
  ];
}
