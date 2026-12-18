"use client";

import { useState } from "react";

const categories = {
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

type CategoryName = keyof typeof categories;


const inputClass =
  "w-full h-[44px] border border-[var(--feature-border-dcdcdc)] rounded-md px-4 text-sm outline-none focus:border-[var(--feature-border-4b35c8)] bg-white";

const selectClass =
  "w-full h-[44px] border border-[var(--feature-border-dcdcdc)] rounded-md px-3 text-sm outline-none focus:border-[var(--feature-border-4b35c8)] bg-white";

const labelClass = "block text-[13px] font-semibold text-[color:var(--feature-text-444)] mb-2";

type ProductDetails = Record<string, string>;

type FieldProps = {
  label: string;
  field: string;
  placeholder?: string;
  required?: boolean;
  details: ProductDetails;
  updateDetail: (key: string, value: string) => void;
};

const Field = ({
  label,
  field,
  placeholder = "",
  required = false,
  details,
  updateDetail,
}: FieldProps) => (
  <div>
    <label className={labelClass}>
      {label} {required && <span className="text-[var(--feature-error-500)]">*</span>}
    </label>
    <input
      type="text"
      value={details[field] || ""}
      onChange={(e) => updateDetail(field, e.target.value)}
      placeholder={placeholder}
      className={inputClass}
    />
  </div>
);

type SelectFieldProps = {
  label: string;
  field: string;
  options: string[];
  required?: boolean;
  details: ProductDetails;
  updateDetail: (key: string, value: string) => void;
};

const SelectField = ({
  label,
  field,
  options,
  required = false,
  details,
  updateDetail,
}: SelectFieldProps) => (
  <div>
    <label className={labelClass}>
      {label} {required && <span className="text-[var(--feature-error-500)]">*</span>}
    </label>
    <select
      value={details[field] || ""}
      onChange={(e) => updateDetail(field, e.target.value)}
      className={selectClass}
    >
      <option value="">Select</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  </div>
);

export default function Home() {

  const [category, setCategory] = useState<CategoryName | "">("");
  const [subCategory, setSubCategory] = useState("");
  const [leafCategory, setLeafCategory] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [productImage, setProductImage] = useState<string | null>(null);
  const [productImageFile, setProductImageFile] = useState<{
    dataUrl: string;
    name: string;
    type: string;
  } | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const [details, setDetails] = useState<Record<string, string>>({});
const [sizeOpen, setSizeOpen] = useState(false);
const [draftSizes, setDraftSizes] = useState<string[]>([]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [generatedCatalog, setGeneratedCatalog] = useState<Record<string, unknown> | null>(null);
  const [generatedCatalogs, setGeneratedCatalogs] = useState<Record<string, unknown>[]>([]);
const [catalogCount, setCatalogCount] = useState(1);

  const updateDetail = (key: string, value: string) => {
    setDetails((prev) => ({ ...prev, [key]: value }));
  };

  const sizeOptions = [
    "XXS",
    "XS",
    "S",
    "M",
    "L",
    "XL",
    "XXL",
    "XXXL",
    "4XL",
    "5XL",
    "6XL",
    "7XL",
  ];

  const colorOptions = [
    "Beige",
    "Black",
    "Blue",
    "Brown",
    "Coral",
    "Cream",
    "Gold",
    "Green",
    "Grey",
    "Grey Melange",
    "Khaki",
    "Lavender",
    "Maroon",
    "Metallic",
    "Multicolour",
    "Mustard",
    "Navy Blue",
    "Nude",
    "Olive",
    "Orange",
    "Peach",
    "Pink",
    "Purple",
    "Red",
    "Rust",
    "Silver",
    "Teal",
    "White",
    "Yellow",
  ];

  const fabricOptions = [
    "100% Polyester",
    "13% Spandex and 87% Polyester",
    "17% Spandex and 83% Polyester",
    "53% Polyester / 47% Polybutylene Terephthalate",
    "80% Nylon and 20% Elasthane",
    "85% Polyester and 15% Spandex",
    "85% Polyester 15% Elastane",
    "Elastane",
    "Lycra",
    "Lycra Blend",
    "Nylon",
    "Nylon Spandex",
    "Poli",
    "Polyester",
    "Polyamide",
    "Polycotton",
    "Polyester Blend",
    "Spandex",
  ];

  const genericNameOptions = [
    "Accessories",
    "Bottom Wear",
    "Garment",
    "Others",
    "Sportswear",
    "Swim Suits",
    "Topwear",
    "Undergarment",
  ];

  const netQuantityOptions = [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10",
  ];

  const closureOptions = [
    "Button",
    "Full Zipped",
    "Half Zipped",
    "No Closure",
    "Quarter Zipped",
  ];

  const fitShapeOptions = ["Regular", "Slim"];

  const neckOptions = [
    "Contrast Collar",
    "Dual Collar",
    "High",
    "Hood",
    "Mock Collar",
    "Round Neck",
    "Slim Collar",
    "Spread Collar",
    "V Neck",
  ];

  const pocketOptions = ["1", "2", "3", "4", "No Pockets"];

  const patternOptions = [
    "Checked",
    "Colorblocked",
    "Dyed/Washed",
    "Embellished",
    "Embroidered",
    "Printed",
    "Self-Design",
    "Solid",
    "Striped",
    "Textured",
  ];

  const sleeveLengthOptions = [
    "Long Sleeves",
    "Short Sleeves",
    "Sleeveless",
    "Three-Quarter Sleeves",
  ];

  const countryOptions = [
    "Afghanistan",
    "Albania",
    "Algeria",
    "Andorra",
    "Angola",
    "Antigua and Barbuda",
    "Argentina",
    "Armenia",
    "Australia",
    "Austria",
    "Azerbaijan",
    "Bahamas",
    "Bahrain",
    "Bangladesh",
    "Barbados",
    "Belarus",
    "Belgium",
    "Belize",
    "Benin",
    "Bhutan",
    "Bolivia",
    "Bosnia and Herzegovina",
    "Botswana",
    "Brazil",
    "Brunei",
    "Bulgaria",
    "Burkina Faso",
    "Burundi",
    "Cambodia",
    "Cameroon",
    "Canada",
    "Cape Verde",
    "Central African Republic",
    "Chad",
    "Chile",
    "China",
    "Colombia",
    "Comoros",
    "Congo",
    "Costa Rica",
    "Croatia",
    "Cuba",
    "Cyprus",
    "Czech Republic",
    "Denmark",
    "Djibouti",
    "Dominica",
    "Dominican Republic",
    "Ecuador",
    "Egypt",
    "El Salvador",
    "Equatorial Guinea",
    "Eritrea",
    "Estonia",
    "Eswatini",
    "Ethiopia",
    "Fiji",
    "Finland",
    "France",
    "Gabon",
    "Gambia",
    "Georgia",
    "Germany",
    "Ghana",
    "Greece",
    "Grenada",
    "Guatemala",
    "Guinea",
    "Guinea-Bissau",
    "Guyana",
    "Haiti",
    "Honduras",
    "Hungary",
    "Iceland",
    "India",
    "Indonesia",
    "Iran",
    "Iraq",
    "Ireland",
    "Israel",
    "Italy",
    "Jamaica",
    "Japan",
    "Jordan",
    "Kazakhstan",
    "Kenya",
    "Kiribati",
    "Kuwait",
    "Kyrgyzstan",
    "Laos",
    "Latvia",
    "Lebanon",
    "Lesotho",
    "Liberia",
    "Libya",
    "Liechtenstein",
    "Lithuania",
    "Luxembourg",
    "Madagascar",
    "Malawi",
    "Malaysia",
    "Maldives",
    "Mali",
    "Malta",
    "Marshall Islands",
    "Mauritania",
    "Mauritius",
    "Mexico",
    "Micronesia",
    "Moldova",
    "Monaco",
    "Mongolia",
    "Montenegro",
    "Morocco",
    "Mozambique",
    "Myanmar",
    "Namibia",
    "Nauru",
    "Nepal",
    "Netherlands",
    "New Zealand",
    "Nicaragua",
    "Niger",
    "Nigeria",
    "North Korea",
    "North Macedonia",
    "Norway",
    "Oman",
    "Pakistan",
    "Palau",
    "Palestine",
    "Panama",
    "Papua New Guinea",
    "Paraguay",
    "Peru",
    "Philippines",
    "Poland",
    "Portugal",
    "Qatar",
    "Romania",
    "Russia",
    "Rwanda",
    "Saint Kitts and Nevis",
    "Saint Lucia",
    "Saint Vincent and the Grenadines",
    "Samoa",
    "San Marino",
    "Sao Tome and Principe",
    "Saudi Arabia",
    "Senegal",
    "Serbia",
    "Seychelles",
    "Sierra Leone",
    "Singapore",
    "Slovakia",
    "Slovenia",
    "Solomon Islands",
    "Somalia",
    "South Africa",
    "South Korea",
    "South Sudan",
    "Spain",
    "Sri Lanka",
    "Sudan",
    "Suriname",
    "Sweden",
    "Switzerland",
    "Syria",
    "Taiwan",
    "Tajikistan",
    "Tanzania",
    "Thailand",
    "Timor-Leste",
    "Togo",
    "Tonga",
    "Trinidad and Tobago",
    "Tunisia",
    "Turkey",
    "Turkmenistan",
    "Tuvalu",
    "Uganda",
    "Ukraine",
    "United Arab Emirates",
    "United Kingdom",
    "United States",
    "Uruguay",
    "Uzbekistan",
    "Vanuatu",
    "Vatican City",
    "Venezuela",
    "Vietnam",
    "Yemen",
    "Zambia",
    "Zimbabwe",
  ];

  const selectedSizes = (details.sizes || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

  const toggleSize = (size: string) => {
    const next = selectedSizes.includes(size)
      ? selectedSizes.filter((v) => v !== size)
      : [...selectedSizes, size];

    updateDetail("sizes", next.join(", "));
  };

  const inputClass =
    "w-full h-[44px] border border-[var(--feature-border-dcdcdc)] rounded-md px-4 text-sm outline-none focus:border-[var(--feature-border-4b35c8)] bg-white";

  const selectClass =
    "w-full h-[44px] border border-[var(--feature-border-dcdcdc)] rounded-md px-3 text-sm outline-none focus:border-[var(--feature-border-4b35c8)] bg-white";

  const labelClass = "block text-[13px] font-semibold text-[color:var(--feature-text-444)] mb-2";

  const categoryData = category ? categories[category] : null;
  const subCategories = categoryData ? Object.keys(categoryData) : [];
  const products: string[] = (() => {
    if (!categoryData || !subCategory || !leafCategory) return [];

    const subData = (categoryData as Record<string, unknown>)[subCategory];

    // Some categories (like Footwear) directly contain an array.
    if (Array.isArray(subData)) {
      return [];
    }

    // Normal 4-level categories contain an object of leaf -> products.
    const leafData = (subData as Record<string, unknown>)?.[leafCategory];

    return Array.isArray(leafData) ? leafData : [];
  })();

  const chooseCategory = (value: CategoryName) => {
    setCategory(value);
    setSubCategory("");
    setLeafCategory("");
    setSelectedCategory("");
    setSelectedProduct("");
  };

  const chooseSubCategory = (value: string) => {
    setSubCategory(value);
    setLeafCategory("");
    setSelectedCategory("");
    setSelectedProduct("");
  };

  const chooseLeaf = (value: string) => {
    setLeafCategory(value);
    setSelectedProduct("");
  };

  const chooseProduct = (value: string) => {
    setSelectedProduct(value);
  };

  return (
    <>
      <div className="px-6 py-7 w-full max-w-[1400px] mx-auto">
      {step === 1 && (
        <>
          {/* HEADER */}
{/* STEPS */}
          <div className="bg-[var(--feature-bg-ffffff)] border-b border-[var(--feature-border-e7e7e7)]">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-8 h-[64px] flex items-center gap-12">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#3285A5] text-white flex items-center justify-center text-xs font-bold">
                  1
                </div>
                <span className="text-[13px] font-semibold">
                  Select Category
                </span>
              </div>

              <div className="flex items-center gap-2 text-[color:var(--feature-text-aaa)]">
                <div className="w-7 h-7 rounded-full bg-[var(--feature-bg-eee)] flex items-center justify-center text-xs font-bold">
                  2
                </div>
                <span className="text-[13px]">Add Product Details</span>
              </div>
            </div>
          </div>

          {/* MAIN */}
          <div className="max-w-[1440px] mx-auto px-6 lg:px-8 py-8">
            <div className="text-[13px] font-semibold mb-3">
              Search Category
            </div>

            {/* SEARCH */}
            <div className="relative mb-6">
              <input
                placeholder="Search category"
                className="w-full max-w-[520px] h-[46px] bg-[var(--feature-bg-ffffff)] border border-[var(--feature-border-e5e9ec)] rounded-lg px-4 text-sm outline-none focus:border-[#3285A5] focus:ring-2 focus:ring-[#3285A5]/10"
              />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.8fr)_minmax(320px,0.9fr)] gap-6 items-start">
            {/* CATEGORY WORKSPACE */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-0 border border-[var(--feature-border-e5e9ec)] rounded-xl overflow-hidden bg-[var(--feature-bg-ffffff)] shadow-sm xl:h-[560px] xl:overflow-hidden">
              {/* BOX 1 — MAIN CATEGORY */}
              <div className="border-r border-[var(--feature-border-e5e9ec)] min-w-0 xl:min-h-0 xl:overflow-y-auto xl:[scrollbar-width:thin] xl:[scrollbar-color:var(--border-strong)_transparent]">
                <div className="sticky top-0 z-10 px-4 py-4 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--feature-text-68737d)] border-b border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f6f8f9)] min-h-[52px]">
                  Your Categories
                </div>

                {Object.keys(categories).map((item) => (
                  <button
                    key={item}
                    onClick={() => chooseCategory(item as CategoryName)}
                    className={`w-full text-left px-4 py-3.5 text-[13px] border-b border-[var(--feature-border-f0f3f5)] transition-colors duration-150 ${
                      category === item
                        ? "bg-[var(--feature-bg-eaf3f6)] text-[color:var(--feature-text-286e89)] font-semibold border-l-[3px] border-l-[#3285A5]"
                        : "hover:bg-[var(--feature-bg-f6f8f9)] text-[color:var(--feature-text-20242a)]"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              {/* BOX 2 — SUB CATEGORY */}
              <div className="border-r border-[var(--feature-border-e5e9ec)] min-w-0 xl:min-h-0 xl:overflow-y-auto xl:[scrollbar-width:thin] xl:[scrollbar-color:var(--border-strong)_transparent]">
                <div className="sticky top-0 z-10 px-4 py-4 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--feature-text-68737d)] border-b border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f6f8f9)] min-h-[52px]">
                  {category || "Select Category"}
                </div>

                {subCategories.length > 0 ? (
                  subCategories.map((item) => (
                    <button
                      key={item}
                      onClick={() => chooseSubCategory(item)}
                      className={`w-full text-left px-4 py-3.5 text-[13px] border-b border-[var(--feature-border-f0f3f5)] transition-colors duration-150 ${
                        subCategory === item
                          ? "bg-[var(--feature-bg-eaf3f6)] text-[color:var(--feature-text-286e89)] font-semibold border-l-[3px] border-l-[#3285A5]"
                          : "hover:bg-[var(--feature-bg-f6f8f9)] text-[color:var(--feature-text-20242a)]"
                      }`}
                    >
                      {item}
                    </button>
                  ))
                ) : (
                  <div className="p-5 text-xs text-[color:var(--feature-text-8b959e)]">
                    Select a main category
                  </div>
                )}
              </div>

              {/* BOX 3 - PRODUCT CATEGORY */}
              <div className="border-r border-[var(--feature-border-e5e9ec)] min-w-0 xl:min-h-0 xl:overflow-y-auto xl:[scrollbar-width:thin] xl:[scrollbar-color:var(--border-strong)_transparent]">
                <div className="sticky top-0 z-10 px-4 py-4 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--feature-text-68737d)] border-b border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f6f8f9)] min-h-[52px]">
                  {subCategory || "Select Subcategory"}
                </div>

                {subCategory && categoryData ? (
                  Object.keys((categoryData as Record<string, unknown>)[subCategory] || {}).map(
                    (item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => chooseLeaf(item)}
                        className={`w-full text-left px-4 py-3.5 text-[13px] border-b border-[var(--feature-border-f0f3f5)] transition-colors duration-150 ${
                          leafCategory === item
                            ? "bg-[var(--feature-bg-eaf3f6)] text-[color:var(--feature-text-286e89)] font-semibold border-l-[3px] border-l-[#3285A5]"
                            : "hover:bg-[var(--feature-bg-f6f8f9)] text-[color:var(--feature-text-20242a)]"
                        }`}
                      >
                        {item}
                      </button>
                    ),
                  )
                ) : (
                  <div className="p-5 text-xs text-[color:var(--feature-text-8b959e)]">
                    Select a subcategory
                  </div>
                )}
              </div>

              {/* BOX 4 – PRODUCT LIST */}
              <div className="min-w-0 xl:min-h-0 xl:overflow-y-auto xl:[scrollbar-width:thin] xl:[scrollbar-color:var(--border-strong)_transparent]">
                <div className="sticky top-0 z-10 px-4 py-4 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--feature-text-68737d)] border-b border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f6f8f9)] min-h-[52px]">
                  {leafCategory || "Select Product"}
                </div>

                {leafCategory ? (
                  products.length > 0 ? (
                    <div className="border-t border-[var(--feature-border-eeeeee)]">
                      {products.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => chooseProduct(item)}
                          className={`w-full text-left px-4 py-3.5 text-[13px] border-b border-[var(--feature-border-f0f3f5)] transition-colors duration-150 ${
                            selectedProduct === item
                              ? "bg-[var(--feature-bg-eaf3f6)] text-[color:var(--feature-text-286e89)] font-semibold border-l-[3px] border-l-[#3285A5]"
                              : "hover:bg-[var(--feature-bg-f6f8f9)] text-[color:var(--feature-text-20242a)]"
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-5 text-xs text-[color:var(--feature-text-8b959e)]">
                      No products available
                    </div>
                  )
                ) : (
                  <div className="p-5 text-xs text-[color:var(--feature-text-8b959e)]">
                    Select a subcategory
                  </div>
                )}
              </div>
            </div>
            {
              /* RIGHT PANEL */
              <aside className="bg-[var(--feature-bg-ffffff)] border border-[var(--feature-border-e5e9ec)] rounded-2xl overflow-hidden shadow-sm">
                {!selectedProduct ? (
                  <div className="min-h-[520px] flex flex-col items-center justify-center p-8 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-[var(--feature-bg-f6f8f9)] border border-[var(--feature-border-e5e9ec)] flex items-center justify-center text-2xl mb-4">
                      ◈
                    </div>
                    <h3 className="text-[17px] font-semibold text-[color:var(--feature-text-20242a)] mb-2">
                      Select a Product
                    </h3>
                    <p className="text-[13px] text-[color:var(--feature-text-68737d)] leading-6 max-w-[280px]">
                      Choose a leaf category from the fourth column. Your product image workspace will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col">
                    {/* SELECTED CATEGORY */}
                    <div className="px-6 py-5 border-b border-[var(--feature-border-e5e9ec)]">
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <h3 className="text-[15px] font-semibold text-[color:var(--feature-text-20242a)]">
                          Selected Category
                        </h3>
                        <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[var(--feature-bg-eaf3f6)] px-3 py-1.5 text-[11px] font-semibold text-[color:var(--feature-text-286e89)]">
                          <span>✓</span> 4 Levels Selected
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-[12px] leading-5">
                        <span className="font-medium text-[color:var(--feature-text-68737d)]">{category}</span>
                        <span className="text-[color:var(--feature-text-aab3ba)]">/</span>
                        <span className="font-medium text-[color:var(--feature-text-68737d)]">{subCategory}</span>
                        <span className="text-[color:var(--feature-text-aab3ba)]">/</span>
                        <span className="font-medium text-[color:var(--feature-text-68737d)]">{leafCategory}</span>
                        <span className="text-[color:var(--feature-text-aab3ba)]">/</span>
                        <span className="font-semibold text-[color:var(--feature-text-20242a)]">{selectedProduct}</span>
                      </div>
                    </div>

                    {/* PRODUCT IMAGE */}
                    <div className="p-6">
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div>
                          <h3 className="text-[15px] font-semibold text-[color:var(--feature-text-20242a)]">
                            Product Image
                          </h3>
                          <p className="text-[12px] text-[color:var(--feature-text-68737d)] mt-1">
                            Upload a clear image of your product
                          </p>
                        </div>
                        <span className="text-[11px] font-medium text-[color:var(--feature-text-3285a5)]">
                          Upload Guidelines
                        </span>
                      </div>

                      <label
                        htmlFor="product-image-upload"
                        className="group min-h-[230px] w-full rounded-xl border-2 border-dashed border-[var(--feature-border-cbd0d6)] bg-[var(--feature-bg-f8fafb)] hover:bg-[var(--feature-bg-f1f7f9)] hover:border-[#3285A5] transition-all cursor-pointer flex flex-col items-center justify-center p-6 text-center"
                      >
                        {productImage ? (
                          <img
                            src={productImage}
                            alt="Product preview"
                            className="max-h-[210px] max-w-full object-contain rounded-lg"
                          />
                        ) : (
                          <>
                            <span className="w-16 h-16 rounded-full bg-[var(--feature-bg-eaf3f6)] text-[color:var(--feature-text-3285a5)] flex items-center justify-center text-3xl mb-4">
                              ↥
                            </span>
                            <span className="text-[14px] font-semibold text-[color:var(--feature-text-20242a)]">
                              Drag & drop your product image here
                            </span>
                            <span className="text-[12px] text-[color:var(--feature-text-68737d)] mt-1">
                              or click to upload
                            </span>
                            <span className="mt-5 inline-flex items-center justify-center h-10 px-6 rounded-lg border border-[#3285A5] text-[color:var(--feature-text-286e89)] bg-[var(--feature-bg-ffffff)] text-[13px] font-semibold group-hover:bg-[var(--feature-bg-eaf3f6)] transition">
                              ↥ Upload Image
                            </span>
                          </>
                        )}
                      </label>

                      <input
                        id="product-image-upload"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const imageUrl = URL.createObjectURL(file);
                          setProductImage(imageUrl);
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === "string") {
                              setProductImageFile({
                                dataUrl: reader.result,
                                name: file.name,
                                type: file.type || "image/jpeg",
                              });
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                      />

                      <div className="mt-4 flex items-start gap-3 rounded-lg bg-[var(--feature-bg-eaf3f6)] px-4 py-3">
                        <span className="text-[color:var(--feature-text-3285a5)] text-base">ⓘ</span>
                        <p className="text-[11px] leading-5 text-[color:var(--feature-text-405967)]">
                          Use a clear, front-facing product image. JPG, JPEG, PNG or WebP recommended.
                        </p>
                      </div>
                    </div>

                    {/* FOOTER */}
                    <div className="px-6 py-5 border-t border-[var(--feature-border-e5e9ec)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <span className="text-[12px] text-[color:var(--feature-text-68737d)]">
                        Step 1 of 2
                      </span>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="h-11 w-full sm:w-auto px-6 rounded-lg text-[13px] font-semibold bg-[#3285A5] text-white hover:bg-[#286E89] transition flex items-center justify-center gap-2"
                      >
                        Continue to Product Details <span>→</span>
                      </button>
                    </div>
                  </div>
                )}
              </aside>

              /* BOTTOM */
            }
            </div>
            <div className="flex justify-between items-center mt-7">
              <button className="h-10 px-5 border border-[var(--feature-border-cbd0d6)] text-[color:var(--feature-text-20242a)] hover:bg-[var(--feature-bg-f6f8f9)] rounded-lg text-sm font-medium">
                Discard Catalog
              </button>

              

            </div>
          </div>
        </>
      )}

      {step === 2 && (
        <section className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 pb-24">
          <div className="bg-[var(--feature-bg-ffffff)] border border-[var(--feature-border-e5e9ec)] rounded-xl overflow-visible shadow-sm">
            {/* HEADER */}
            <div className="px-7 py-6 border-b border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)]">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[22px] font-semibold tracking-tight text-[color:var(--feature-text-20242a)]">
                    Product Details
                  </h2>
                  <p className="text-[13px] text-[color:var(--feature-text-68737d)] mt-1">
                    Add complete product information for your catalog.
                  </p>
                </div>

                <div className="text-[12px] font-medium text-[color:var(--feature-text-68737d)]">Step 2 of 2</div>
              </div>
            </div>



            {/* BASIC PRODUCT INFORMATION */}
            <div className="p-4 sm:p-6 lg:p-8">
              <div className="mb-9">
                <h3 className="text-[16px] font-semibold text-[color:var(--feature-text-20242a)] mb-5">
                  Product & Inventory
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-5">
                  <Field
                    label="Product Name"
                    field="productName"
                    placeholder="Enter Product Name"
                    required
                  
          details={details}
          updateDetail={updateDetail}
        />


                  <Field
                    label="Net Weight (gms)"
                    field="netWeight"
                    placeholder="Enter weight in grams"
                    required
                  
          details={details}
          updateDetail={updateDetail}
        />

                  {/* SIZE SELECTOR - MEESHO STYLE */}
<div className="mb-9 relative">
  <h3 className="text-[15px] font-semibold text-[color:var(--feature-text-20242a)] mb-2">
    Sizes <span className="text-[var(--feature-error-500)]">*</span>
  </h3>

  <div className="relative">
    <button
      type="button"
      onClick={() => {
        setDraftSizes(selectedSizes);
        setSizeOpen((prev) => !prev);
      }}
      className="w-full h-[44px] px-3 rounded-lg border border-[var(--feature-border-dcdcdc)] bg-[var(--feature-bg-ffffff)] text-sm text-left flex items-center justify-between focus:outline-none focus:border-[#3285A5]"
    >
      <span className={selectedSizes.length ? "text-[color:var(--feature-text-555)]" : "text-[color:var(--feature-text-8b959e)]"}>
        {selectedSizes.length ? selectedSizes.join(", ") : "Select"}
      </span>

      <span
        className={`text-[color:var(--feature-text-666)] transition-transform ${
          sizeOpen ? "rotate-180" : ""
        }`}
      >
        ▾
      </span>
    </button>

    {sizeOpen && (
      <div className="absolute z-50 mt-1 w-full max-w-[420px] bg-[var(--feature-bg-ffffff)] border border-[var(--feature-border-e0e0e0)] rounded-lg shadow-lg p-4">
        <div className="grid grid-cols-3 gap-x-5 gap-y-4">
          {sizeOptions.map((size) => {
            const checked = draftSizes.includes(size);

            return (
              <label
                key={size}
                className="flex items-center gap-2 cursor-pointer text-sm text-[color:var(--feature-text-444)]"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    setDraftSizes((prev) =>
                      prev.includes(size)
                        ? prev.filter((item) => item !== size)
                        : [...prev, size]
                    );
                  }}
                  className="h-4 w-4 accent-[#3285A5] cursor-pointer"
                />
                <span>{size}</span>
              </label>
            );
          })}
        </div>

        <div className="flex items-center justify-between mt-5 pt-3 border-t border-[var(--feature-border-e5e9ec)]">
          <button
            type="button"
            onClick={() => setDraftSizes([])}
            className="text-sm text-[color:var(--feature-text-3285a5)] font-medium hover:underline"
          >
            Clear Filter
          </button>

          <button
            type="button"
            onClick={() => {
              updateDetail("sizes", draftSizes.join(", "));
              setSizeOpen(false);
            }}
            className="px-5 h-[36px] rounded-lg bg-[#3285A5] text-white text-sm font-semibold hover:bg-[#286E89] transition"
          >
            Apply
          </button>
        </div>
      </div>
    )}
  </div>
</div>

        <Field
                    label="Style Code / Product ID"
                    field="styleCode"
                    placeholder="Optional"
                  
          details={details}
          updateDetail={updateDetail}
        />

                </div>
              </div>

              {/* SIZE TABLE */}
              {selectedSizes.length > 0 && (
                <div className="mb-9">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-[15px] font-semibold text-[color:var(--feature-text-20242a)]">
                      Size-wise Pricing & Inventory
                    </h3>

                    <span className="text-[12px] text-[color:var(--feature-text-68737d)]">
                      {selectedSizes.length} size
                      {selectedSizes.length > 1 ? "s" : ""} selected
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-[var(--feature-border-e5e9ec)] rounded-lg">
                    <table className="w-full min-w-[1000px] text-sm">
                      <thead>
                        <tr className="bg-[var(--feature-bg-f6f8f9)] border-b border-[var(--feature-border-e5e9ec)]">
                          <th className="text-left px-4 py-3 font-semibold text-[color:var(--feature-text-555)]">
                            Size
                          </th>
                          <th className="text-left px-4 py-3 font-semibold text-[color:var(--feature-text-555)]">
                            Meesho Price
                          </th>
                          <th className="text-left px-4 py-3 font-semibold text-[color:var(--feature-text-555)]">
                            Return Price
                          </th>
                          <th className="text-left px-4 py-3 font-semibold text-[color:var(--feature-text-555)]">
                            MRP
                          </th>
                          <th className="text-left px-4 py-3 font-semibold text-[color:var(--feature-text-555)]">
                            Inventory
                          </th>
                          <th className="text-left px-4 py-3 font-semibold text-[color:var(--feature-text-555)]">
                            SKU ID
                          </th>
                          <th className="text-left px-4 py-3 font-semibold text-[color:var(--feature-text-555)]">
                            Chest (inch)
                          </th>
                          <th className="text-left px-4 py-3 font-semibold text-[color:var(--feature-text-555)]">
                            Length (inch)
                          </th>
                          <th className="text-left px-4 py-3 font-semibold text-[color:var(--feature-text-555)]">
                            Shoulder (inch)
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {selectedSizes.map((size) => (
                          <tr
                            key={size}
                            className="border-b border-[var(--feature-border-e5e9ec)] last:border-b-0"
                          >
                            <td className="px-4 py-3 font-semibold text-[color:var(--feature-text-444)]">
                              {size}
                            </td>

                            {[
                              ["price", "Price"],
                              ["returnPrice", "Return"],
                              ["mrp", "MRP"],
                              ["inventory", "Inventory"],
                              ["sku", "SKU"],
                              ["chest", "Chest"],
                              ["length", "Length"],
                              ["shoulder", "Shoulder"],
                            ].map(([key, placeholder]) => (
                              <td key={key} className="px-3 py-2">
                                <input
                                  type="text"
                                  value={details[`${key}_${size}`] || ""}
                                  onChange={(e) =>
                                    updateDetail(
                                      `${key}_${size}`,
                                      e.target.value,
                                    )
                                  }
                                  placeholder={placeholder}
                                  className="w-full h-[40px] border border-[var(--feature-border-e5e9ec)] rounded-lg px-3 text-sm outline-none focus:border-[#3285A5]"
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* PRODUCT DETAILS */}
              <div className="border-t border-[var(--feature-border-e5e9ec)] pt-7 mb-9">
                <h3 className="text-[16px] font-semibold text-[color:var(--feature-text-20242a)] mb-5">
                  Product Details
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-5">
                  <SelectField
                    label="Color"
                    field="color"
                    options={colorOptions}
                    required
                  
          details={details}
          updateDetail={updateDetail}
        />

                  <SelectField
                    label="Fabric"
                    field="fabric"
                    options={fabricOptions}
                    required
                  
          details={details}
          updateDetail={updateDetail}
        />

                  <SelectField
                    label="Generic Name"
                    field="genericName"
                    options={genericNameOptions}
                    required
                  
          details={details}
          updateDetail={updateDetail}
        />

                  <Field
                    label="Included Components"
                    field="includedComponents"
                    placeholder="Enter included components"
                  
          details={details}
          updateDetail={updateDetail}
        />

                  <SelectField
                    label="Net Quantity"
                    field="netQuantity"
                    options={netQuantityOptions}
                    required
                  
          details={details}
          updateDetail={updateDetail}
        />

                  <SelectField
                    label="Country of Origin"
                    field="countryOfOrigin"
                    options={countryOptions}
                    required
                  
          details={details}
          updateDetail={updateDetail}
        />
                </div>
              </div>

              {/* MANUFACTURER / PACKER / IMPORTER */}

              <div className="border-t border-[var(--feature-border-e5e9ec)] pt-7 mb-9">
                <h3 className="text-[16px] font-semibold text-[color:var(--feature-text-20242a)] mb-5">
                  Manufacturer Details
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-5">
                  <Field
                    label="Manufacturer Name"
                    field="manufacturerName"
                    placeholder="Enter manufacturer name"
                    required
                  
          details={details}
          updateDetail={updateDetail}
        />

                  <Field
                    label="Manufacturer Pincode"
                    field="manufacturerPincode"
                    placeholder="Enter manufacturer pincode"
                    required
                  
          details={details}
          updateDetail={updateDetail}
        />

                  <div className="lg:col-span-2">
                    <Field
                      label="Manufacturer Address"
                      field="manufacturerAddress"
                      placeholder="Enter complete manufacturer address"
                      required
                    
          details={details}
          updateDetail={updateDetail}
        />
                  </div>
                </div>
              </div>

              <div className="border-t border-[var(--feature-border-e5e9ec)] pt-7 mb-9">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[15px] font-semibold text-[color:var(--feature-text-20242a)]">
                    Packer Details
                  </h3>

                  <label className="flex items-center gap-2 text-[12px] text-[color:var(--feature-text-555)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={details.sameAsManufacturer === "true"}
                      onChange={(e) => {
                        const checked = e.target.checked;

                        updateDetail(
                          "sameAsManufacturer",
                          checked ? "true" : "false",
                        );

                        if (checked) {
                          setDetails((prev) => ({
                            ...prev,
                            packerName: prev.manufacturerName || "",
                            packerAddress: prev.manufacturerAddress || "",
                            packerPincode: prev.manufacturerPincode || "",
                          }));
                        }
                      }}
                    />
                    Same as Manufacturer Details
                  </label>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-5">
                  <Field
                    label="Packer Name"
                    field="packerName"
                    placeholder="Enter packer name"
                    required
                  
          details={details}
          updateDetail={updateDetail}
        />

                  <Field
                    label="Packer Pincode"
                    field="packerPincode"
                    placeholder="Enter packer pincode"
                    required
                  
          details={details}
          updateDetail={updateDetail}
        />

                  <div className="lg:col-span-2">
                    <Field
                      label="Packer Address"
                      field="packerAddress"
                      placeholder="Enter complete packer address"
                      required
                    
          details={details}
          updateDetail={updateDetail}
        />
                  </div>
                </div>
              </div>

              <div className="border-t border-[var(--feature-border-e5e9ec)] pt-7 mb-9">
                <h3 className="text-[16px] font-semibold text-[color:var(--feature-text-20242a)] mb-5">
                  Importer Details
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-5">
                  <Field
                    label="Importer Name"
                    field="importerName"
                    placeholder="Enter importer name"
                  
          details={details}
          updateDetail={updateDetail}
        />

                  <Field
                    label="Importer Pincode"
                    field="importerPincode"
                    placeholder="Enter importer pincode"
                  
          details={details}
          updateDetail={updateDetail}
        />

                  <div className="lg:col-span-2">
                    <Field
                      label="Importer Address"
                      field="importerAddress"
                      placeholder="Enter complete importer address"
                    
          details={details}
          updateDetail={updateDetail}
        />
                  </div>
                </div>
              </div>

              {/* OTHER ATTRIBUTES */}

              <div className="border-t border-[var(--feature-border-e5e9ec)] pt-7 mb-9">
                <h3 className="text-[15px] font-semibold text-[color:var(--feature-text-20242a)] mb-5">
                  Other Attributes
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-5">
                  {/* BRAND — DATABASE COMING AFTER LAUNCH */}
                  <div>
                    <label className={labelClass}>Brand</label>

                    <select
                      disabled
                      className={`${selectClass} bg-[var(--feature-bg-f6f8f9)] text-[color:var(--feature-text-8b959e)] cursor-not-allowed`}
                    >
                      <option>Coming Soon</option>
                    </select>
                  </div>

                  {/* CLOSURE */}

                  <SelectField
                    label="Closure"
                    field="closure"
                    options={closureOptions}
                  
          details={details}
          updateDetail={updateDetail}
        />

                  {/* FIT / SHAPE */}

                  <SelectField
                    label="Fit / Shape"
                    field="fitShape"
                    options={fitShapeOptions}
                  
          details={details}
          updateDetail={updateDetail}
        />

                  {/* NECK */}

                  <SelectField
                    label="Neck"
                    field="neck"
                    options={neckOptions}
                  
          details={details}
          updateDetail={updateDetail}
        />

                  {/* NUMBER OF POCKETS */}

                  <SelectField
                    label="Number of Pockets"
                    field="numberOfPockets"
                    options={pocketOptions}
                  
          details={details}
          updateDetail={updateDetail}
        />

                  {/* ORIGINALS — AFTER LAUNCH */}

                  <div>
                    <label className={labelClass}>Originals</label>

                    <select
                      disabled
                      className={`${selectClass} bg-[var(--feature-bg-f6f8f9)] text-[color:var(--feature-text-8b959e)] cursor-not-allowed`}
                    >
                      <option>Coming Soon</option>
                    </select>
                  </div>

                  {/* PATTERN */}

                  <SelectField
                    label="Pattern"
                    field="pattern"
                    options={patternOptions}
                  
          details={details}
          updateDetail={updateDetail}
        />

                  {/* SLEEVE LENGTH */}

                  <SelectField
                    label="Sleeve Length"
                    field="sleeveLength"
                    options={sleeveLengthOptions}
                  
          details={details}
          updateDetail={updateDetail}
        />
                </div>
              </div>

              {/* DESCRIPTION */}
              <div className="border-t border-[var(--feature-border-e5e9ec)] pt-7 mb-4">
                <h3 className="text-[16px] font-semibold text-[color:var(--feature-text-20242a)] mb-5">
                  Product Description
                </h3>

                <textarea
                  rows={4}
                  maxLength={1400}
                  value={details.description || ""}
                  onChange={(e) => updateDetail("description", e.target.value)}
                  placeholder="Describe your product..."
                  className="w-full border border-[var(--feature-border-e5e9ec)] rounded-lg px-4 py-3 text-sm outline-none resize-y focus:border-[#3285A5] focus:ring-2 focus:ring-[#3285A5]/10"
                />

                <div className="flex justify-end mt-1">
                  <span className="text-[11px] text-[color:var(--feature-text-8b959e)]">
                    {(details.description || "").length}/1400
                  </span>
                </div>
              </div>
            </div>

            {/* FOOTER */}
            <div className="sticky bottom-0 z-20 px-4 sm:px-7 py-4 border-t border-[var(--feature-border-e5e9ec)] flex items-center justify-between gap-3 bg-[var(--feature-bg-ffffff)] shadow-[0_-8px_24px_rgba(32,36,42,0.06)]">
              <button
                type="button"
                onClick={() => {
          setStep(1);
        }}
                className="h-[43px] px-6 rounded-lg border border-[#3285A5] text-[color:var(--feature-text-3285a5)] text-sm font-semibold hover:bg-[#3285A5]/5 transition"
              >
                ← Back
              </button>

              <button
                type="button"
onClick={() => setStep(3)}
          disabled={isGenerating}
                className="h-[43px] px-8 rounded-lg bg-[#3285A5] text-white text-sm font-semibold hover:bg-[#286E89] transition"
              >
                Continue to Catalog Count →
              </button>
            </div>
          </div>
        </section>
      )}
    

      {step === 3 && (
        <section className="mx-auto w-full max-w-[1180px] px-4 sm:px-6 pb-12">
          <div className="overflow-hidden rounded-2xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] shadow-[0_16px_48px_rgba(32,36,42,0.07)]">

            {/* STEP PROGRESS */}
            <div className="border-b border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-fafbfc)] px-5 py-5 sm:px-9">
              <div className="mx-auto flex max-w-[760px] items-center justify-between">
                {[
                  { number: "01", label: "Select Category", status: "complete" },
                  { number: "02", label: "Product Details", status: "complete" },
                  { number: "03", label: "Catalog Count", status: "active" },
                ].map((item, index) => (
                  <div key={item.number} className="flex flex-1 items-center last:flex-none">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        item.status === "complete"
                          ? "bg-[#20242A] text-white"
                          : "bg-[#3285A5] text-white"
                      }`}>
                        {item.status === "complete" ? "✓" : item.number}
                      </div>
                      <span className={`hidden text-xs font-semibold sm:block ${
                        item.status === "active" ? "text-[color:var(--feature-text-286e89)]" : "text-[color:var(--feature-text-68737d)]"
                      }`}>
                        {item.label}
                      </span>
                    </div>
                    {index < 2 && (
                      <div className="mx-3 h-px flex-1 bg-[var(--feature-bg-dce3e7)] sm:mx-5" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr]">

              {/* LEFT: CONTENT AND CONTROLS */}
              <div className="flex flex-col px-6 py-8 sm:px-9 sm:py-10 lg:px-11">

                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--feature-bg-eaf3f6)] text-[color:var(--feature-text-3285a5)]">
                  <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="1.8">
                    <path d="m12 3 9 5-9 5-9-5 9-5Z" strokeLinejoin="round" />
                    <path d="m3 12 9 5 9-5M3 16l9 5 9-5" strokeLinejoin="round" />
                  </svg>
                </div>

                <h2 className="max-w-[470px] text-[27px] font-bold leading-[1.2] tracking-[-1px] text-[color:var(--feature-text-20242a)] sm:text-[34px]">
                  How many catalogs do you want to generate?
                </h2>

                <p className="mt-4 max-w-[470px] text-[14px] leading-7 text-[color:var(--feature-text-68737d)] sm:text-[15px]">
                  Create multiple catalogs for the same product with different images, titles and keywords to improve product visibility on Meesho.
                </p>

                {/* FEATURE HIGHLIGHTS */}
                <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-fafbfc)] p-3">
                    <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--feature-bg-eaf3f6)] text-[color:var(--feature-text-3285a5)]">
                      <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="2">
                        <path d="M12 3v18M3 12h18" strokeLinecap="round" />
                      </svg>
                    </div>
                    <p className="text-xs font-bold text-[color:var(--feature-text-20242a)]">1–20 Catalogs</p>
                    <p className="mt-1 text-[10px] leading-4 text-[color:var(--feature-text-68737d)]">Flexible quantity</p>
                  </div>

                  <div className="rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-fafbfc)] p-3">
                    <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--feature-bg-eaf3f6)] text-[color:var(--feature-text-3285a5)]">
                      <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="2">
                        <path d="M4 19V5m0 14h16M8 15v-4m4 4V7m4 8V9m4 6V4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <p className="text-xs font-bold text-[color:var(--feature-text-20242a)]">More Visibility</p>
                    <p className="mt-1 text-[10px] leading-4 text-[color:var(--feature-text-68737d)]">More listing variations</p>
                  </div>

                  <div className="rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-fafbfc)] p-3">
                    <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--feature-bg-eaf3f6)] text-[color:var(--feature-text-3285a5)]">
                      <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="2">
                        <rect x="4" y="4" width="16" height="16" rx="2" />
                        <path d="M8 9h8M8 13h8M8 17h4" strokeLinecap="round" />
                      </svg>
                    </div>
                    <p className="text-xs font-bold text-[color:var(--feature-text-20242a)]">Unique Catalogs</p>
                    <p className="mt-1 text-[10px] leading-4 text-[color:var(--feature-text-68737d)]">Separate catalog content</p>
                  </div>
                </div>

                {/* COUNT SELECTOR */}
                <div className="mt-8 border-t border-[var(--feature-border-e5e9ec)] pt-7">
                  <p className="mb-4 text-xs font-bold uppercase tracking-[1.3px] text-[color:var(--feature-text-68737d)]">
                    Select catalog quantity
                  </p>

                  <div className="flex items-center gap-3 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => setCatalogCount((prev) => Math.max(1, prev - 1))}
                      disabled={catalogCount <= 1}
                      aria-label="Decrease catalog count"
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[var(--feature-border-d8e0e5)] bg-[var(--feature-bg-ffffff)] text-2xl font-medium text-[color:var(--feature-text-20242a)] transition hover:border-[#3285A5] hover:bg-[var(--feature-bg-eaf3f6)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      −
                    </button>

                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={catalogCount}
                      aria-label="Number of catalogs"
                      onChange={(e) => {
                        const value = Number(e.target.value);
                        if (Number.isNaN(value)) return;
                        setCatalogCount(Math.min(20, Math.max(1, value)));
                      }}
                      className="h-14 min-w-0 flex-1 rounded-xl border border-[var(--feature-border-c9dce4)] bg-[var(--feature-bg-f6f9fa)] text-center text-3xl font-bold text-[color:var(--feature-text-20242a)] outline-none transition focus:border-[#3285A5] focus:ring-4 focus:ring-[#3285A5]/10"
                    />

                    <button
                      type="button"
                      onClick={() => setCatalogCount((prev) => Math.min(20, prev + 1))}
                      disabled={catalogCount >= 20}
                      aria-label="Increase catalog count"
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[var(--feature-border-d8e0e5)] bg-[var(--feature-bg-ffffff)] text-2xl font-medium text-[color:var(--feature-text-20242a)] transition hover:border-[#3285A5] hover:bg-[var(--feature-bg-eaf3f6)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>

                  <p className="mt-3 text-center text-sm text-[color:var(--feature-text-68737d)]">
                    <span className="font-bold text-[color:var(--feature-text-20242a)]">{catalogCount}</span>{" "}
                    {catalogCount === 1 ? "catalog will" : "catalogs will"} be generated
                  </p>

                  {generationError && (
                    <p className="mt-4 rounded-lg border border-[var(--feature-error-border)] bg-[var(--feature-error-bg)] px-4 py-3 text-sm text-[var(--feature-error-700)]">
                      {generationError}
                    </p>
                  )}
                </div>
              </div>

              {/* RIGHT: PRODUCT CATALOG VISUAL */}
              <div className="relative flex min-h-[390px] items-center justify-center overflow-hidden border-t border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f5f8f9)] px-7 py-12 lg:min-h-full lg:border-l lg:border-t-0">

                <div className="absolute right-[-70px] top-[-80px] h-64 w-64 rounded-full border border-[var(--feature-border-dce8ec)]" />
                <div className="absolute bottom-[-100px] left-[-80px] h-72 w-72 rounded-full border border-[var(--feature-border-dce8ec)]" />
                <div className="absolute right-10 top-10 h-3 w-3 rounded-full bg-[#3285A5]/40" />
                <div className="absolute bottom-16 right-16 h-2 w-2 rounded-full bg-[#3285A5]/50" />

                <div className="relative w-full max-w-[370px]">

                  <div className="absolute left-12 right-1 top-12 h-[290px] rotate-[15deg] rounded-2xl border border-[var(--feature-border-e1e8eb)] bg-[var(--feature-bg-f1f5f6)] shadow-sm" />
                <div className="absolute left-10 right-3 top-10 h-[290px] rotate-[12deg] rounded-2xl border border-[var(--feature-border-dce3e7)] bg-[var(--feature-bg-f9fbfc)] shadow-[0_18px_35px_rgba(32,36,42,0.07)]" />
                  <div className="absolute left-5 right-7 top-5 h-[290px] rotate-[6deg] rounded-2xl border border-[var(--feature-border-dce3e7)] bg-[var(--feature-bg-ffffff)] shadow-[0_16px_30px_rgba(32,36,42,0.09)]" />

                  <div className="relative z-10 rounded-2xl border border-[var(--feature-border-dce5e9)] bg-[var(--feature-bg-ffffff)] p-4 shadow-[0_24px_55px_rgba(32,36,42,0.16)] sm:p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[color:var(--feature-text-8a969e)]">OCTEWE CATALOG</p>
                        <p className="mt-1 text-sm font-bold text-[color:var(--feature-text-20242a)]">Product preview</p>
                      </div>
                      <div className="rounded-full bg-[var(--feature-bg-eaf3f6)] px-3 py-1.5 text-[11px] font-bold text-[color:var(--feature-text-286e89)]">
                        {catalogCount} / 20
                      </div>
                    </div>

                    <div className="relative flex h-[220px] items-center justify-center overflow-hidden rounded-xl border border-[var(--feature-border-e8eef0)] bg-gradient-to-br from-[var(--feature-from-eef3f5)] to-[var(--feature-to-f8fafb)]">
                      {productImage ? (
                        <img
                          src={productImage}
                          alt="Selected product"
                          className="h-full w-full object-contain p-3"
                        />
                      ) : (
                        <svg viewBox="0 0 240 220" className="h-full w-full p-5" fill="none">
                          <path d="m78 40 24-13h36l24 13 34 26-23 34-19-12v91H86V88l-19 12-23-34 34-26Z" fill="#DCEBF0" stroke="#3285A5" strokeWidth="2.5" strokeLinejoin="round"/>
                          <path d="M102 27c1 18 9 29 18 29s17-11 18-29" stroke="#3285A5" strokeWidth="2.5"/>
                          <path d="M86 88v91h68V88" stroke="#A5AFB7" strokeWidth="2"/>
                        </svg>
                      )}
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="h-2.5 w-3/4 rounded-full bg-[var(--feature-bg-dce3e7)]" />
                      <div className="h-2 w-1/2 rounded-full bg-[var(--feature-bg-e9eef0)]" />
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-[10px] font-semibold text-[color:var(--feature-text-68737d)]">Catalog variations</span>
                        <span className="text-xs font-bold text-[color:var(--feature-text-3285a5)]">{catalogCount} selected</span>
                      </div>
                    </div>
                  </div>

                  <div className="absolute -right-3 -top-5 z-20 flex items-center gap-2 rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] px-3 py-2.5 shadow-lg sm:-right-7">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--feature-bg-eaf3f6)] text-[color:var(--feature-text-3285a5)]">
                      <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="2">
                        <path d="M4 17 10 11l4 4 6-8M14 7h6v6" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-[color:var(--feature-text-20242a)]">Catalog creation</p>
                      <p className="text-[9px] text-[color:var(--feature-text-68737d)]">Ready to generate</p>
                    </div>
                  </div>

                  <div className="absolute -bottom-5 -left-3 z-20 rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] px-4 py-3 shadow-lg sm:-left-7">
                    <p className="text-[10px] font-semibold text-[color:var(--feature-text-68737d)]">Selected quantity</p>
                    <p className="mt-0.5 text-lg font-bold text-[color:var(--feature-text-20242a)]">{catalogCount} catalogs</p>
                  </div>
                </div>
              </div>
            </div>

            {/* FOOTER ACTIONS */}
            <div className="flex flex-col-reverse gap-3 border-t border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-9">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="h-12 rounded-xl border border-[var(--feature-border-cbd0d6)] bg-[var(--feature-bg-ffffff)] px-7 text-sm font-semibold text-[color:var(--feature-text-20242a)] transition hover:bg-[var(--feature-bg-f6f8f9)]"
              >
                ← Back
              </button>

              <button
                  type="button"
                  disabled={isGenerating}
                  onClick={async () => {
                    setIsGenerating(true);
                    setGenerationError("");

                    try {
                      if (catalogCount < 1 || catalogCount > 20) {
                        throw new Error("Please choose between 1 and 20 catalogs.");
                      }

                      const response = await fetch("/api/generate-catalog", {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                          product: {
                            ...details,
                            category,
                            subCategory,
                            leafCategory,
                            selectedCategory,
                            productImage,
                          },
                          catalogCount,
                        }),
                      });

                      const data = await response.json();

                      if (!response.ok || !data.success) {
                        throw new Error(data.error || "Failed to generate catalog");
                      }

                      const catalogs = Array.isArray(data.catalogs) ? data.catalogs : [];

                      setGeneratedCatalogs(catalogs);
                      setGeneratedCatalog(data.result);

                      // Send the completed catalog job directly
                      // to the Octewe Chrome extension.
                      try {
                        const extensionId =
                          "hjccbgahdilefldnmepgnajgdebelibd";

                        const chromeRuntime = (
                          window as typeof window & {
                            chrome?: {
                              runtime?: {
                                sendMessage?: (
                                  extensionId: string,
                                  message: unknown,
                                  callback?: (response: unknown) => void
                                ) => void;
                                lastError?: {
                                  message?: string;
                                };
                              };
                            };
                          }
                        ).chrome?.runtime;

                        const sendMessage = chromeRuntime?.sendMessage;

                        if (sendMessage) {
                          await new Promise<void>((resolve, reject) => {
                            sendMessage(
                              extensionId,
                              {
                                type: "OCTEWE_CATALOG_JOB",
                                job: {
                                  jobId: crypto.randomUUID(),
                                  createdAt: Date.now(),

                                  productContext: {
                                    ...details,
                                    category,
                                    subCategory,
                                    leafCategory,
                                    selectedCategory,
                                    selectedProduct,
                                  },

                                  productImage: productImageFile,
                                  catalogs,
                                },
                              },
                              (response) => {
                                const lastError =
                                  chromeRuntime?.lastError;

                                if (lastError) {
                                  reject(
                                    new Error(
                                      lastError.message ||
                                        "Extension communication failed"
                                    )
                                  );
                                  return;
                                }

                                const extensionResponse =
                                  typeof response === "object" && response !== null
                                    ? (response as { success?: boolean; error?: string })
                                    : undefined;

                                if (!extensionResponse?.success) {
                                  reject(
                                    new Error(
                                      extensionResponse?.error ||
                                        "Octewe extension rejected the catalog job"
                                    )
                                  );
                                  return;
                                }

                                console.log(
                                  "OCTEWE: Catalog job delivered to extension",
                                  response
                                );

                                resolve();
                              }
                            );
                          });
                        } else {
                          console.warn(
                            "OCTEWE: Chrome extension API is not available on this page."
                          );
                        }
                      } catch (extensionError) {
                        console.error(
                          "OCTEWE extension communication error:",
                          extensionError
                        );
                      }

                      setStep(4);
                    } catch (error) {
                      console.error("Catalog generation error:", error);
                      setGenerationError(
                        error instanceof Error
                          ? error.message
                          : "Something went wrong while generating the catalog."
                      );
                    } finally {
                      setIsGenerating(false);
                    }
                  }}
                  className="h-12 px-7 sm:px-9 rounded-xl bg-[#3285A5] text-white text-sm font-semibold shadow-sm transition hover:bg-[#286E89] disabled:opacity-60"
                >
                  Generate {catalogCount} {catalogCount === 1 ? "Catalog" : "Catalogs"} →
                </button>
            </div>
          </div>
        </section>
      )}{step === 4 && (
        <section className="mx-auto w-full max-w-[1050px] px-4 pb-10">
          <div className="bg-[var(--feature-bg-ffffff)] border border-[var(--feature-border-e5e5e5)] rounded-lg overflow-hidden">

            {isGenerating ? (
              <div className="min-h-[500px] flex flex-col items-center justify-center text-center">
                <div className="h-10 w-10 border-4 border-[var(--feature-border-4b35c8)] border-t-transparent rounded-full animate-spin mb-5" />

                <h2 className="text-[20px] font-semibold text-[color:var(--feature-text-333)]">
                  Generating catalogs
                </h2>

                <p className="mt-2 text-[13px] text-[color:var(--feature-text-888)]">
                  Octewe is creating your catalogs...
                </p>
              </div>

            ) : generationError ? (

              <div className="min-h-[500px] flex flex-col items-center justify-center text-center px-6">

                <h2 className="text-[20px] font-semibold text-[color:var(--feature-text-333)]">
                  Catalog generation failed
                </h2>

                <p className="mt-2 text-[13px] text-[color:var(--feature-text-888)] max-w-[600px]">
                  {generationError}
                </p>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="mt-6 h-[42px] px-6 rounded-md bg-[#4b35c8] text-white text-sm font-semibold hover:bg-[#5f3fff] transition"
                >
                  ← Back to Product Details
                </button>

              </div>

            ) : (

              <div>

                {/* HEADER */}
                <div className="px-6 py-5 border-b border-[var(--feature-border-eeeeee)]">

                  <div className="flex items-center justify-between">

                    <div>
                      <h2 className="text-[20px] font-semibold text-[color:var(--feature-text-333)]">
                        Generated Catalogs
                      </h2>

                      <p className="mt-1 text-[13px] text-[color:var(--feature-text-888)]">
                        Octewe generated {generatedCatalogs.length} catalog
                        {generatedCatalogs.length !== 1 ? "s" : ""} for your product.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="h-[40px] px-5 rounded-md border border-[var(--feature-border-4b35c8)] text-[color:var(--feature-text-4b35c8)] text-sm font-semibold hover:bg-[var(--feature-bg-f7f5ff)] transition"
                    >
                      ← Edit Product
                    </button>

                  </div>

                </div>


                {/* GENERATED CATALOGS */}
                <div className="p-6 space-y-5">

                  {generatedCatalogs.map((catalog, index) => {

                    const data =
                      typeof catalog === "object" && catalog !== null
                        ? catalog as Record<string, unknown>
                        : {};

                    const product =
                      typeof data.product === "object" &&
                      data.product !== null
                        ? data.product as Record<string, unknown>
                        : {};

                    const title =
                      typeof data.title === "string"
                        ? data.title
                        : `Catalog ${index + 1}`;

                    const description =
                      typeof data.description === "string"
                        ? data.description
                        : "";

                    const keywords =
                      Array.isArray(data.keywords)
                        ? data.keywords.filter(
                            (keyword): keyword is string =>
                              typeof keyword === "string"
                          )
                        : [];

                    const getString = (value: unknown) =>
                      typeof value === "string" || typeof value === "number"
                        ? String(value)
                        : "";

                    const fields = [
                      ["Product Name", product.productName],
                      ["Color", product.color],
                      ["Fabric", product.fabric],
                      ["Generic Name", product.genericName],
                      ["Country of Origin", product.countryOfOrigin],
                      ["Net Quantity", product.netQuantity],
                      ["Net Weight", product.netWeight],
                      ["Sizes", product.sizes],
                      ["Category", product.category],
                      ["Sub Category", product.subCategory],
                      ["Leaf Category", product.leafCategory],
                    ];

                    return (
                      <div
                        key={index}
                        className="border border-[var(--feature-border-e4e4e4)] rounded-lg overflow-hidden bg-[var(--feature-bg-ffffff)]"
                      >

                        {/* CARD HEADER */}
                        <div className="px-5 py-4 border-b border-[var(--feature-border-eeeeee)] bg-[var(--feature-bg-fafafa)] flex items-center justify-between">

                          <div className="flex items-center gap-3">

                            <div className="h-8 w-8 rounded-md bg-[#4b35c8] text-white flex items-center justify-center text-sm font-semibold">
                              {index + 1}
                            </div>

                            <div>
                              <p className="text-[12px] text-[color:var(--feature-text-888)]">
                                Catalog
                              </p>

                              <h3 className="text-[15px] font-semibold text-[color:var(--feature-text-333)]">
                                Catalog {index + 1}
                              </h3>
                            </div>

                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(
                                JSON.stringify(catalog, null, 2)
                              );
                            }}
                            className="h-[34px] px-4 rounded-md border border-[var(--feature-border-ddd)] bg-[var(--feature-bg-ffffff)] text-[12px] font-medium text-[color:var(--feature-text-555)] hover:border-[var(--feature-border-4b35c8)] hover:text-[color:var(--feature-text-4b35c8)] transition"
                          >
                            Copy
                          </button>

                        </div>


                        {/* CARD BODY */}
                        <div className="p-5">

                          {/* SEO TITLE */}
                          <div className="mb-6">

                            <p className="text-[11px] uppercase tracking-wide font-semibold text-[color:var(--feature-text-888)] mb-2">
                              SEO Title
                            </p>

                            <div className="border border-[var(--feature-border-e5e5e5)] rounded-md px-4 py-3 bg-[var(--feature-bg-fafafa)]">

                              <p className="text-[14px] font-medium text-[color:var(--feature-text-333)] leading-6">
                                {title}
                              </p>

                            </div>

                          </div>


                          {/* PRODUCT INFORMATION */}
                          <div className="mb-6">

                            <p className="text-[11px] uppercase tracking-wide font-semibold text-[color:var(--feature-text-888)] mb-3">
                              Product Information
                            </p>

                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">

                              {fields.map(([label, value]) => {

                                const text = getString(value);

                                if (!text) return null;

                                return (
                                  <div
                                    key={String(label)}
                                    className="border border-[var(--feature-border-eeeeee)] rounded-md px-3 py-3"
                                  >

                                    <p className="text-[11px] text-[color:var(--feature-text-999)] mb-1">
              {String(label)}
                                    </p>

                                    <p className="text-[13px] text-[color:var(--feature-text-444)] font-medium">
                                      {text}
                                    </p>

                                  </div>
                                );
                              })}

                            </div>

                          </div>


                          {/* DESCRIPTION */}
                          {description && (
                            <div className="mb-6">

                              <p className="text-[11px] uppercase tracking-wide font-semibold text-[color:var(--feature-text-888)] mb-2">
                                Product Description
                              </p>

                              <div className="border border-[var(--feature-border-eeeeee)] rounded-md px-4 py-4">

                                <p className="text-[13px] text-[color:var(--feature-text-555)] leading-6 whitespace-pre-wrap">
                                  {description}
                                </p>

                              </div>

                            </div>
                          )}


                          {/* KEYWORDS */}
                          {keywords.length > 0 && (
                            <div>

                              <p className="text-[11px] uppercase tracking-wide font-semibold text-[color:var(--feature-text-888)] mb-3">
                                SEO Keywords
                              </p>

                              <div className="flex flex-wrap gap-2">

                                {keywords.map((keyword, keywordIndex) => (
                                  <span
                                    key={`${keyword}-${keywordIndex}`}
                                    className="px-3 py-1.5 rounded-full bg-[var(--feature-bg-f5f3ff)] text-[color:var(--feature-text-4b35c8)] text-[12px] font-medium"
                                  >
                                    {keyword}
                                  </span>
                                ))}

                              </div>

                            </div>
                          )}

                        </div>

                      </div>
                    );
                  })}


                  {/* EMPTY STATE */}
                  {generatedCatalogs.length === 0 && (
                    <div className="py-20 text-center">

                      <h3 className="text-[17px] font-semibold text-[color:var(--feature-text-333)]">
                        No catalogs generated
                      </h3>

                      <p className="mt-2 text-[13px] text-[color:var(--feature-text-888)]">
                        Something went wrong while creating your catalogs.
                      </p>

                    </div>
                  )}

                </div>


                {/* FOOTER */}
                <div className="px-6 py-4 border-t border-[var(--feature-border-eeeeee)] flex items-center justify-between bg-[var(--feature-bg-fff)]">

                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="h-[43px] px-6 rounded-md border border-[var(--feature-border-4b35c8)] text-[color:var(--feature-text-4b35c8)] text-sm font-semibold hover:bg-[var(--feature-bg-f7f5ff)] transition"
                  >
                    ← Edit Product
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      window.scrollTo({
                        top: 0,
                        behavior: "smooth",
                      });
                    }}
                    className="h-[43px] px-7 rounded-md bg-[#4b35c8] text-white text-sm font-semibold hover:bg-[#5f3fff] transition"
                  >
                    Back to Top ↑
                  </button>

                </div>

              </div>
            )}

          </div>
        </section>
      )}

      </div>
    </>
  );
}
