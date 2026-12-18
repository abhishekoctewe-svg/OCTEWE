const iconPaths = {
  home: "M3 10.5 12 3l9 7.5M5.5 9v11h13V9M9 20v-6h6v6",
  catalog: "M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h8",
  truck: "M3 6h12v11H3zM15 10h4l3 4v3h-7M7 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  sparkles: "m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z",
  details: "M4 5h16v14H4zM8 9h8M8 13h8M8 16h5",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
  history: "M3 10a9 9 0 1 1 2.5 8.4M3 5v5h5m4-3v5l3 2",
} as const;

export type WorkspaceIconName = keyof typeof iconPaths;

export function WorkspaceIcon({ name, size = 20 }: { name: WorkspaceIconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={iconPaths[name]} />
  </svg>;
}

export const workspaceTools = [
  { name: "Catalog Generator", href: "/catalog-generator", icon: "catalog", description: "Draft product titles, descriptions, and category-specific attributes." },
  { name: "Shipping Optimizer", href: "/shipping-optimizer", icon: "truck", description: "Prepare and compare product image variations for shipping review." },
  { name: "AI Image Studio", href: "/ai-images", icon: "sparkles", description: "Create product image variations from an original photo." },
  { name: "Product Details", href: "/product-details", icon: "details", description: "Add product information and attributes within Catalog Generator." },
] as const;

export const workspaceHome = { name: "Dashboard", href: "/dashboard", icon: "home" } as const;
