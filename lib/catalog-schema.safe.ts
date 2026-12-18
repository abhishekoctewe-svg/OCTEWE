export type CatalogFieldType =
  | "text"
  | "number"
  | "select"
  | "multiselect"
  | "textarea"
  | "image";

export interface CatalogField {
  id: string;
  label: string;
  type: CatalogFieldType;
  required: boolean;
  options?: string[];
  placeholder?: string;
  group?: string;
}

export interface CatalogCategory {
  id: string;
  name: string;
  subcategories: string[];
  fields: CatalogField[];
}

const commonFields: CatalogField[] = [
  {
    id: "gst",
    label: "GST",
    type: "select",
    required: true,
    options: ["0", "5", "12", "18", "28"],
    group: "Product, Size and Inventory",
  },
  {
    id: "hsnCode",
    label: "HSN Code",
    type: "text",
    required: true,
    placeholder: "Enter HSN code",
    group: "Product, Size and Inventory",
  },
  {
    id: "netWeight",
    label: "Net Weight (gms)",
    type: "number",
    required: true,
    group: "Product, Size and Inventory",
  },
  {
    id: "styleCode",
    label: "Style code / Product ID",
    type: "text",
    required: false,
    group: "Product, Size and Inventory",
  },
  {
    id: "productName",
    label: "Product Name",
    type: "text",
    required: true,
    placeholder: "Enter product name",
    group: "Product, Size and Inventory",
  },

  {
    id: "color",
    label: "Color",
    type: "select",
    required: true,
    options: [
      "Black",
      "White",
      "Red",
      "Blue",
      "Green",
      "Pink",
      "Yellow",
      "Maroon",
      "Navy Blue",
      "Beige",
      "Grey",
      "Other",
    ],
    group: "Product Details",
  },
  {
    id: "fabric",
    label: "Fabric",
    type: "select",
    required: true,
    options: [
      "Cotton",
      "Rayon",
      "Viscose",
      "Georgette",
      "Chiffon",
      "Polyester",
      "Silk",
      "Linen",
      "Other",
    ],
    group: "Product Details",
  },
  {
    id: "genericName",
    label: "Generic Name",
    type: "select",
    required: true,
    options: [
      "T-Shirt",
      "Shirt",
      "Top",
      "Kurta",
      "Dress",
      "Other",
    ],
    group: "Product Details",
  },
  {
    id: "netQuantity",
    label: "Net Quantity (N)",
    type: "number",
    required: true,
    group: "Product Details",
  },
  {
    id: "countryOfOrigin",
    label: "Country of Origin",
    type: "select",
    required: true,
    options: ["India", "China", "Other"],
    group: "Product Details",
  },
  {
    id: "manufacturerName",
    label: "Manufacturer Name",
    type: "text",
    required: true,
    group: "Product Details",
  },
  {
    id: "manufacturerAddress",
    label: "Manufacturer Address",
    type: "text",
    required: true,
    group: "Product Details",
  },
  {
    id: "manufacturerPincode",
    label: "Manufacturer Pincode",
    type: "text",
    required: true,
    group: "Product Details",
  },
  {
    id: "packerName",
    label: "Packer Name",
    type: "text",
    required: true,
    group: "Product Details",
  },
  {
    id: "packerAddress",
    label: "Packer Address",
    type: "text",
    required: true,
    group: "Product Details",
  },
  {
    id: "packerPincode",
    label: "Packer Pincode",
    type: "text",
    required: true,
    group: "Product Details",
  },
  {
    id: "importerName",
    label: "Importer Name",
    type: "text",
    required: true,
    group: "Product Details",
  },
  {
    id: "importerAddress",
    label: "Importer Address",
    type: "text",
    required: true,
    group: "Product Details",
  },
  {
    id: "importerPincode",
    label: "Importer Pincode",
    type: "text",
    required: true,
    group: "Product Details",
  },

  {
    id: "brand",
    label: "Brand",
    type: "select",
    required: false,
    options: ["No Brand", "Generic", "Other"],
    group: "Other Attributes",
  },
  {
    id: "pattern",
    label: "Pattern",
    type: "select",
    required: false,
    options: [
      "Printed",
      "Solid",
      "Embroidered",
      "Floral",
      "Striped",
      "Geometric",
      "Other",
    ],
    group: "Other Attributes",
  },
  {
    id: "description",
    label: "Description",
    type: "textarea",
    required: false,
    placeholder: "Enter description",
    group: "Other Attributes",
  },
];

const activeTShirtFields: CatalogField[] = [
  {
    id: "sleeveLength",
    label: "Sleeve Length",
    type: "select",
    required: true,
    options: ["Sleeveless", "Half Sleeve", "Three Quarter", "Full Sleeve"],
    group: "Category Attributes",
  },
  {
    id: "neckType",
    label: "Neck Type",
    type: "select",
    required: true,
    options: ["Round", "V-Neck", "Boat Neck", "Collar", "Keyhole", "Other"],
    group: "Category Attributes",
  },
  {
    id: "fit",
    label: "Fit",
    type: "select",
    required: true,
    options: ["Regular", "Slim", "Oversized", "Relaxed", "Other"],
    group: "Category Attributes",
  },
];

export const catalogCategories: CatalogCategory[] = [
  {
    id: "women-clothing",
    name: "Women Clothing",
    subcategories: [
      "Kurtis",
      "Kurta Sets",
      "Sarees",
      "Dresses",
      "Tops",
      "Lehengas",
      "Gowns",
    ],
    fields: commonFields,
  },
  {
    id: "men-clothing",
    name: "Men Clothing",
    subcategories: [
      "T-Shirts",
      "Shirts",
      "Jeans",
      "Trousers",
      "Kurtas",
      "Jackets",
    ],
    fields: commonFields,
  },
  {
    id: "jewellery",
    name: "Jewellery",
    subcategories: [
      "Necklaces",
      "Earrings",
      "Bangles",
      "Rings",
      "Chains",
      "Bracelets",
    ],
    fields: commonFields,
  },
  {
    id: "home-kitchen",
    name: "Home & Kitchen",
    subcategories: [
      "Kitchen Tools",
      "Storage",
      "Cookware",
      "Home Decor",
      "Cleaning",
    ],
    fields: commonFields,
  },
];

export function getCategoryFields(
  categoryId: string,
  subcategory?: string
): CatalogField[] {
  const category = catalogCategories.find(
    (item) => item.id === categoryId
  );

  if (!category) return [];

  if (
    categoryId === "men-clothing" &&
    subcategory?.toLowerCase().includes("t-shirt")
  ) {
    return [...category.fields, ...activeTShirtFields];
  }

  return category.fields;
}

export function getCategory(categoryId: string) {
  return catalogCategories.find((item) => item.id === categoryId);
}
