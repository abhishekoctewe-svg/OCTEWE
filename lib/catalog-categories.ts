export const categories = {
  "Men Fashion": {
    "Mens Clothing": {
      "Mens Topwear": [
        "T-Shirt",
        "Shirt",
        "Top & Bottom Set",
        "Personalized T-Shirts",
        "Dad & Daughter T-Shirts",
        "Dad & Son T-Shirts",
        "Active T-Shirts",
        "Brother & Sister T-Shirts",
        "Jumpsuit",
        "Plus Size T-Shirts",
        "Swim Suits",
      ],
      "Mens Sportswear": ["Active Shorts", "Gym Vest", "Tracksuit"],
      "Mens Ethnic Wear": [
        "Dhotis, Mundus & Lungis",
        "Ethnic Jackets",
        "Kurta Set",
        "Kurtas",
        "Sherwanis",
      ],
      "Mens Bottomwear": [
        "Jeans",
        "Shorts",
        "Trackpants",
        "Trousers",
        "Three-Fourths",
        "Dungarees",
        "Swimming Shorts",
      ],
      "Top & Bottom Set": ["Suit Sets"],
      "Mens Inner & Sleepwear": [
        "Boxers",
        "Briefs",
        "Lounge Pants",
        "Trunks",
        "Vests",
        "Nightsuits",
      ],
      "Mens Unstitched Fabric": [
        "Shirt Fabric",
        "Pant Fabric",
        "Top & Bottom Fabric",
        "Suit Fabric",
      ],
      "Mens Raincoat": ["Rain Coat"],
      "Mens Winterwear": [
        "Blazers",
        "Jackets",
        "Sweaters",
        "Sweatshirts",
        "Shrugs",
        "Thermal Topwear",
        "Thermal Bottomwear",
        "Thermal Set",
        "Men Shawls",
      ],
    },
    Footwear: {
      "Shoes": [
        "Casual Shoes",
        "Formal Shoes",
        "Sports Shoes",
        "Loafers",
        "Floaters",
        "Boots",
        "Sneakers",
        "Safety Shoes",
      ],
      "Flipflops & Slippers": [
        "Flipflops",
        "Sliders",
        "Clogs",
      ],
      "Sandals & Floaters": [
        "Sandals",
        "Floaters",
      ],
      "Ethnic Footwear": [
        "Other Ethnic Flats",
        "Mojaris and Juttis",
      ],
      "Shoe Accessories": ["Shoe Accessories"],
    },
    Accessories: {
      "Belts": [],
      "Caps & Hats": [],
      "Mufflers, Scarves & Gloves": [],
      "Handkerchiefs": [],
      "Jewellery": [],
      "Socks": [],
      "Keychains": [],
      "Friendship Bands": [],
      "Men Hair Extensions/Wigs": [],
      "Sunglasses": [],
      "Wallets": [],
      "Watches": [],
      "Earmuffs": [],
      "Headbands": [],
      "Wrist Bands": [],
      "Men Apparel": [],
    },
  },
  "Women Fashion": {
    "Women Clothing": ["Kurtis", "Sarees", "Dresses", "Tops", "Ethnic Wear"],
    Footwear: ["Flats", "Heels", "Sandals", "Slippers"],
    Accessories: ["Jewellery", "Bags", "Watches", "Hair Accessories"],
  },

  "Home & Living": {
    "Home Decor": ["Wall Decor", "Photo Frames", "Clocks", "Artificial Plants"],
    Kitchen: ["Kitchen Tools", "Storage", "Cookware", "Serveware"],
    "Home Furnishing": ["Bedsheets", "Curtains", "Cushion Covers"],
  },

  "Kids & Toys": {
    "Kids Clothing": ["T-Shirts", "Dresses", "Ethnic Wear", "Nightwear"],
    Toys: ["Educational Toys", "Soft Toys", "Remote Control Toys"],
  },

  "Personal Care & Wellness": {
    "Personal Care": ["Skin Care", "Hair Care", "Bath & Body"],
    Wellness: ["Fitness Accessories", "Health Care"],
  },

  "Mobiles & Tablets": {
    Mobiles: ["Smartphones", "Feature Phones"],
    Accessories: ["Cases & Covers", "Chargers", "Cables", "Screen Protectors"],
  },

  "Consumer Electronics": {
    Electronics: ["Headphones", "Speakers", "Cameras", "Smart Devices"],
    Accessories: ["Cables", "Adapters", "Other Accessories"],
  },

  "Beauty & Personal Care": {
    Beauty: ["Makeup", "Fragrances", "Skin Care", "Hair Care"],
  },

  "Sports & Fitness": {
    Fitness: ["Gym Accessories", "Yoga", "Sports Equipment"],
    Sportswear: ["T-Shirts", "Track Pants", "Shorts"],
  },
} as const;

export type CategoryName = keyof typeof categories;
export type CategoryPath = {
  category: CategoryName | "";
  subCategory: string;
  leafCategory: string;
  selectedProduct: string;
};

export const emptyCategoryPath: CategoryPath = { category: "", subCategory: "", leafCategory: "", selectedProduct: "" };

type Branch = Record<string, readonly string[] | Record<string, readonly string[]>>;

export function getCatalogBranch(category: string, subCategory: string) {
  if (!Object.hasOwn(categories, category)) return undefined;
  const branch: Branch = categories[category as CategoryName];
  return Object.hasOwn(branch, subCategory) ? branch[subCategory] : undefined;
}

function isFlat(branch: NonNullable<ReturnType<typeof getCatalogBranch>>): branch is readonly string[] {
  return Array.isArray(branch);
}

export function getCatalogLeaves(path: CategoryPath): readonly string[] {
  const branch = getCatalogBranch(path.category, path.subCategory);
  return !branch ? [] : isFlat(branch) ? branch : Object.keys(branch);
}

export function getCatalogProducts(path: CategoryPath): readonly string[] {
  const branch = getCatalogBranch(path.category, path.subCategory);
  return branch && !isFlat(branch) && Object.hasOwn(branch, path.leafCategory) ? branch[path.leafCategory] : [];
}

export function isCompleteCatalogPath(path: CategoryPath) {
  const leaves = getCatalogLeaves(path);
  const products = getCatalogProducts(path);
  return leaves.includes(path.leafCategory) && (products.length ? products.includes(path.selectedProduct) : path.selectedProduct === "");
}

export function catalogPathParts(path: CategoryPath) {
  return [path.category, path.subCategory, path.leafCategory, path.selectedProduct].filter(Boolean);
}

export const catalogPaths = (Object.keys(categories) as CategoryName[]).flatMap((category) =>
  Object.keys(categories[category]).flatMap((subCategory) => {
    const parent = { category, subCategory, leafCategory: "", selectedProduct: "" };
    return getCatalogLeaves(parent).flatMap((leafCategory) => {
      const leaf = { ...parent, leafCategory };
      const products = getCatalogProducts(leaf);
      return products.length ? products.map((selectedProduct) => ({ ...leaf, selectedProduct })) : [leaf];
    });
  }),
);
