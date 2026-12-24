"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  catalogPathParts, catalogPaths, categories, emptyCategoryPath, getCatalogLeaves, getCatalogProducts,
  isCompleteCatalogPath, type CategoryName, type CategoryPath,
} from "@/lib/catalog-categories";
import { apparelSizes, baseFields, categoryFields, fieldMaxLength, hasApparelSizes, labelingFields, productFields, sizeFields } from "@/lib/catalog-fields";
import { buildCatalogChoices, catalogCsv, catalogFacts, validateCatalogProduct, type CatalogProduct, type CatalogResult } from "@/lib/catalog-content";
import type { CatalogField } from "@/lib/catalog-schema";
import { WorkspaceIcon } from "@/components/workspace-navigation";
import styles from "./catalog.module.css";

const steps = ["Select Category", "Product details", "Review & generate", "Catalogs"] as const;
const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const maxImageBytes = 10 * 1024 * 1024;
type DraftImage = { url: string; name: string };

function isSupportedImage(bytes: Uint8Array, type: string) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte);
  return type === "image/webp" && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
}

function OptionField({ label, value, options, onChange, disabled = false }: {
  label: string; value: string; options: readonly string[]; onChange: (value: string) => void; disabled?: boolean;
}) {
  return <div className={styles.categoryColumn}>
    <label className={styles.field}>
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
    <div className={styles.categoryList} role="group" aria-label={label}>
      <p>{label}</p>
      {options.map((option) => <button type="button" key={option} aria-pressed={option === value}
        onClick={() => onChange(option)}>{option}</button>)}
      {!options.length && <span>{disabled ? "Select the previous category" : "No further selection needed"}</span>}
    </div>
  </div>;
}

function ProductField({ field, value, onChange }: { field: CatalogField; value: string; onChange: (value: string) => void }) {
  const id = "catalog-field-" + field.id;
  const maxLength = fieldMaxLength(field.id);
  const label = field.label + (field.required ? " *" : "");
  if (field.type === "multiselect") {
    const selected = value ? value.split(", ") : [];
    return <fieldset className={styles.field}>
      <legend>{label}</legend>
      <div className={styles.checks}>
        {field.options?.map((option) => <label key={option}>
          <input type="checkbox" checked={selected.includes(option)} onChange={(event) =>
            onChange((event.target.checked ? [...selected, option] : selected.filter((item) => item !== option)).join(", "))
          } />{option}
        </label>)}
      </div>
    </fieldset>;
  }
  const integer = field.id.startsWith("inventory_") || ["netQuantity", "numberOfPockets", "packSize"].includes(field.id);
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    {field.type === "select" ? <select id={id} value={value} onChange={(event) => onChange(event.target.value)} required={field.required}>
      <option value="">Select an option</option>
      {field.options?.map((option) => <option key={option}>{option}</option>)}
    </select> : field.type === "textarea" ? <textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} rows={4} />
      : <input id={id} value={value} onChange={(event) => onChange(event.target.value)} required={field.required}
        maxLength={maxLength} inputMode={field.type === "number" ? (integer ? "numeric" : "decimal") : undefined}
        pattern={field.type === "number" ? (integer ? "[0-9]+" : "[0-9]+(?:\\.[0-9]+)?") : undefined} />}
  </div>;
}

function FactList({ product }: { product: CatalogProduct }) {
  return <dl className={styles.facts}>
    {catalogFacts(product).map(({ id, label, value }) => <div key={id}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}

function DraftPreview({ image }: { image: DraftImage }) {
  return <div className={styles.imagePreview}><Image src={image.url} alt="Uploaded product" fill unoptimized sizes="320px" /></div>;
}

function validResults(value: unknown, count: number): value is CatalogResult[] {
  return Array.isArray(value) && value.length === count && value.every((item, index) =>
    !!item && typeof item === "object" && item.catalogNumber === index + 1 &&
    typeof item.title === "string" && !!item.title.trim() &&
    typeof item.description === "string" && !!item.description.trim() &&
    Array.isArray(item.keywords) && item.keywords.length > 0 && item.keywords.every((word: unknown) => typeof word === "string" && !!word.trim()) &&
    item.product && typeof item.product === "object" && !Array.isArray(item.product)
  );
}

export default function CatalogGenerator() {
  const [step, setStep] = useState(0);
  const [path, setPath] = useState<CategoryPath>(emptyCategoryPath);
  const [search, setSearch] = useState("");
  const [image, setImage] = useState<DraftImage | null>(null);
  const [imageError, setImageError] = useState("");
  const [details, setDetails] = useState<Record<string, string>>({});
  const [sizes, setSizes] = useState<string[]>([]);
  const [count, setCount] = useState(1);
  const [catalogs, setCatalogs] = useState<CatalogResult[]>([]);
  const [activeCatalog, setActiveCatalog] = useState(0);
  const [pending, setPending] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [detailsChecked, setDetailsChecked] = useState(false);
  const [notice, setNotice] = useState("");
  const [copyError, setCopyError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const focusStep = useRef(false);
  const imageVersion = useRef(0);
  const imageUrl = useRef<string | null>(null);
  const inFlight = useRef<AbortController | null>(null);

  const complete = isCompleteCatalogPath(path);
  const leafOptions = getCatalogLeaves(path);
  const productOptions = getCatalogProducts(path);
  const product: CatalogProduct = {
    ...Object.fromEntries(productFields(path, sizes).filter(({ id }) => details[id]?.trim()).map(({ id }) => [id, details[id].trim()])),
    ...path,
    selectedCategory: path.selectedProduct || path.leafCategory,
    ...(hasApparelSizes(path) && sizes.length ? { sizes: sizes.join(", ") } : {}),
  };
  const validationError = validateCatalogProduct(product);
  const countLimit = complete && !validationError ? buildCatalogChoices(product).maxCount : 0;
  const selectedCount = Math.min(count, Math.max(countLimit, 1));
  const active = catalogs[activeCatalog];
  const choices = search.trim() ? catalogPaths.filter((choice) => {
    const haystack = catalogPathParts(choice).join(" ").toLowerCase();
    return search.trim().toLowerCase().split(/\s+/).every((word) => haystack.includes(word));
  }).slice(0, 12) : [];

  useEffect(() => {
    if (focusStep.current) {
      heading.current?.focus();
      focusStep.current = false;
    }
  }, [step]);

  useEffect(() => () => {
    imageVersion.current++;
    if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    inFlight.current?.abort();
  }, []);

  function move(next: number) {
    if (next === step) return;
    focusStep.current = true;
    setNotice("");
    setCopyError("");
    setStep(next);
  }

  async function chooseImage(file: File) {
    const version = ++imageVersion.current;
    setImageError("");
    if (!imageTypes.includes(file.type) || !file.size || file.size > maxImageBytes) {
      setImageError("Choose a JPG, PNG, or WebP image up to 10 MB.");
      return;
    }
    let url: string | undefined;
    try {
      const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      if (!isSupportedImage(bytes, file.type)) throw Error();
      url = URL.createObjectURL(file);
      const preview = new window.Image();
      preview.src = url;
      await preview.decode();
      if (!preview.naturalWidth || !preview.naturalHeight || preview.naturalWidth * preview.naturalHeight > 40000000) throw Error();
      if (version !== imageVersion.current) return;
      if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
      setImage({ url, name: file.name });
      imageUrl.current = url;
      url = undefined;
    } catch {
      if (version === imageVersion.current) setImageError("Couldn’t read this image. Use a valid JPG, PNG, or WebP up to 40 megapixels.");
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  }

  function removeImage() {
    imageVersion.current++;
    if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    imageUrl.current = null;
    setImage(null);
    setImageError("");
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || validationError || !countLimit) return;
    const controller = new AbortController();
    inFlight.current = controller;
    setPending(true);
    setGenerationError("");
    let timedOut = false;
    const timer = window.setTimeout(() => { timedOut = true; controller.abort(); }, 34000);
    try {
      const response = await fetch("/api/generate-catalog", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product, catalogCount: selectedCount }), signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.success !== true || !validResults(data.catalogs, selectedCount)) {
        throw Error(typeof data?.error === "string" ? data.error : "Generation returned no usable results. Try again.");
      }
      setCatalogs(data.catalogs);
      setActiveCatalog(0);
      move(3);
    } catch (error) {
      if (!controller.signal.aborted || timedOut) {
        setGenerationError(timedOut ? "Generation timed out. Your draft and earlier results are safe."
          : error instanceof Error ? error.message : "Generation failed. Your draft is safe.");
      }
    } finally {
      window.clearTimeout(timer);
      inFlight.current = null;
      if (!controller.signal.aborted || timedOut) setPending(false);
    }
  }

  function editResult(value: Partial<Pick<CatalogResult, "title" | "description" | "keywords">>) {
    setCatalogs((previous) => previous.map((catalog, index) => index === activeCatalog ? { ...catalog, ...value } : catalog));
  }

  async function copy(text: string, label: string) {
    setNotice("");
    setCopyError("");
    try {
      await navigator.clipboard.writeText(text);
      setNotice(label + " copied.");
    } catch {
      setCopyError("Clipboard unavailable. Select the field text and copy it manually.");
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([catalogCsv(catalogs)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "octewe-catalog.csv";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Catalog CSV downloaded.");
  }

  function renderFields(fields: typeof baseFields) {
    return <div className={styles.fields}>
      {fields.map((field) => <ProductField key={field.id} field={field} value={details[field.id] || ""}
        onChange={(value) => setDetails((previous) => ({ ...previous, [field.id]: value }))} />)}
    </div>;
  }

  function footer(back: number, action: ReactNode) {
    return <div className={styles.footer}>
      <button className={styles.secondary} type="button" disabled={pending} onClick={() => move(back)}>Back</button>
      {action}
    </div>;
  }

  return <div className={styles.workspace}>
    {catalogs.length > 0 && step !== 3 && <header className={styles.header}>
      <button className={styles.secondary} type="button" disabled={pending} onClick={() => move(3)}>View saved results</button>
    </header>}

    <nav aria-label="Catalog steps" className={styles.steps}>
      <ol>{steps.map((label, index) => <li key={label}>
        <button type="button" aria-current={step === index ? "step" : undefined} disabled={pending ||
          (index === 1 && !complete) || (index === 2 && (!complete || !!validationError)) || (index === 3 && !catalogs.length)}
          onClick={() => move(index)}><span>{index + 1}</span>{label}</button>
      </li>)}</ol>
    </nav>

    <section className={styles.panel} aria-labelledby="catalog-step-title">
      <div className={step === 0 ? "sr-only" : styles.panelHeading}>
        <h2 ref={heading} tabIndex={-1} id="catalog-step-title">{steps[step]}</h2>
        {step > 0 && step < 3 && <p>{catalogPathParts(path).join(" / ")}</p>}
      </div>

      {step === 0 && <>
        <div className={styles.categoryLayout}>
          <div className={styles.picker}>
            <div className={styles.field}><label htmlFor="catalog-search">Search Category</label>
              <input id="catalog-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search category" /></div>
            {search.trim() && <ul className={styles.searchResults} aria-label="Matching category paths">
              {choices.map((choice) => <li key={catalogPathParts(choice).join("\0")}>
                <button type="button" onClick={() => { setPath(choice); setSearch(""); }}>{catalogPathParts(choice).join(" / ")}</button>
              </li>)}
              {!choices.length && <li>No matching paths. Try another term or browse below.</li>}
            </ul>}
            <div className={styles.categoryFields}>
              <OptionField label="Category" value={path.category} options={Object.keys(categories)} onChange={(category) => setPath({ ...emptyCategoryPath, category: category as CategoryName })} />
              <OptionField label="Subcategory" value={path.subCategory} options={path.category ? Object.keys(categories[path.category]) : []} disabled={!path.category}
                onChange={(subCategory) => setPath({ ...path, subCategory, leafCategory: "", selectedProduct: "" })} />
              <OptionField label="Product category" value={path.leafCategory} options={leafOptions} disabled={!leafOptions.length}
                onChange={(leafCategory) => setPath({ ...path, leafCategory, selectedProduct: "" })} />
              <OptionField label="Product" value={path.selectedProduct} options={productOptions} disabled={!productOptions.length}
                onChange={(selectedProduct) => setPath({ ...path, selectedProduct })} />
            </div>
            {complete && <p className={styles.path} role="status">{catalogPathParts(path).join(" / ")}</p>}
          </div>
          <div className={styles.upload} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files[0];
            if (file) void chooseImage(file);
          }}>
            {!complete && <div className={styles.selectPrompt}>
              <span aria-hidden="true">◈</span>
              <h3>Select a Product</h3>
              <p>Choose a category path to prepare your product details.</p>
            </div>}
            <div className={styles.field}>
              <label htmlFor="catalog-image">Product image <small>(optional)</small></label>
              <input id="catalog-image" type="file" accept={imageTypes.join(",")} aria-describedby="catalog-image-help"
                onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void chooseImage(file); event.currentTarget.value = ""; }} />
            </div>
            <p id="catalog-image-help" className={styles.help}>JPG, PNG or WebP, up to 10 MB. Preview stays in this browser.</p>
            {imageError && <p role="alert" className={styles.error}>{imageError}</p>}
            {image && <><DraftPreview image={image} /><div className={styles.imageName}><span>{image.name}</span><button type="button" className={styles.textButton} onClick={removeImage}>Remove image</button></div></>}
          </div>
        </div>
        <div className={styles.footer}><button className={styles.primary} type="button" disabled={!complete} onClick={() => move(1)}>
          Continue to product details <WorkspaceIcon name="arrow" size={16} /></button></div>
      </>}

      {step === 1 && <form onInvalidCapture={(event) => {
        const group = (event.target as HTMLElement).closest("details");
        if (group) group.open = true;
      }} onSubmit={(event) => {
        event.preventDefault();
        setDetailsChecked(true);
        if (!validationError) move(2);
      }}>
        <div className={styles.content}>
          <h3 className={styles.fieldTitle}>Product &amp; Inventory</h3>
          {renderFields(baseFields)}
          {!!categoryFields(path).length && <div className={styles.formGroup}><h3>Category attributes</h3>{renderFields(categoryFields(path))}</div>}
          {hasApparelSizes(path) && <fieldset className={styles.formGroup}>
            <legend>Available sizes</legend>
            <div className={styles.checks}>{apparelSizes.map((size) => <label key={size}>
              <input type="checkbox" checked={sizes.includes(size)} onChange={(event) => setSizes((previous) =>
                event.target.checked ? [...previous, size] : previous.filter((value) => value !== size)
              )} />{size}</label>)}</div>
            {sizes.map((size) => <details className={styles.optional} key={size}>
              <summary>Pricing and inventory for {size}</summary>
              {renderFields(sizeFields(path).map((field) => ({ ...field, id: field.id + "_" + size })))}
            </details>)}
          </fieldset>}
          <details className={styles.optional}>
            <summary>Inventory and labeling details</summary>{renderFields(labelingFields)}
          </details>
          {detailsChecked && validationError && <p className={styles.error} role="alert">{validationError}</p>}
        </div>
        {footer(0, <button type="submit" className={styles.primary}>Review product <WorkspaceIcon name="arrow" size={16} /></button>)}
      </form>}

      {step === 2 && <form onSubmit={generate} aria-busy={pending}>
        <div className={styles.reviewLayout}>
          <div><h3>Seller-provided facts</h3><FactList product={product} /></div>
          <div className={styles.generateSettings}>
            {image && <DraftPreview image={image} />}
            <label className={styles.field}><span>Catalog variations</span>
              <select value={selectedCount} disabled={pending || !countLimit} onChange={(event) => setCount(Number(event.target.value))} aria-describedby="catalog-count-note">
                {Array.from({ length: Math.max(countLimit, 1) }, (_, index) => <option key={index + 1}>{index + 1}</option>)}
              </select>
            </label>
            <p className={styles.help} id="catalog-count-note">Available variations depend on the product facts you supply. Images stay local and aren’t used for generation.</p>
            {catalogs.length > 0 && <p className={styles.help}>A successful generation replaces the previous set. Download existing results first to keep them.</p>}
            {generationError && <p className={styles.error} role="alert">{generationError}</p>}
            {pending && <p role="status" className={styles.help}>Preparing catalog variations…</p>}
          </div>
        </div>
        {footer(1, <button type="submit" className={styles.primary} disabled={pending || !countLimit}>
          {pending ? "Generating…" : "Generate " + selectedCount + (selectedCount === 1 ? " catalog" : " catalogs")}
        </button>)}
      </form>}

      {step === 3 && active && <>
        <div className={styles.content}>
          <div className={styles.resultsBar}>
            <label className={styles.field}><span>Variation</span>
              <select value={activeCatalog} onChange={(event) => { setActiveCatalog(Number(event.target.value)); setNotice(""); setCopyError(""); }}>
                {catalogs.map(({ catalogNumber }, index) => <option key={catalogNumber} value={index}>Catalog {catalogNumber} of {catalogs.length}</option>)}
              </select>
            </label>
            <button type="button" className={styles.secondary} onClick={() => void copy(JSON.stringify(active, null, 2), "Catalog")}>Copy catalog</button>
          </div>
          <div className={styles.reviewLayout}>
            <div className={styles.resultFields}>
              <div className={styles.field}><div className={styles.fieldHeading}><label htmlFor="catalog-title">Product title</label>
                <button className={styles.textButton} type="button" onClick={() => void copy(active.title, "Title")}>Copy title</button></div>
                <input id="catalog-title" maxLength={180} value={active.title} onChange={(event) => editResult({ title: event.target.value })} />
              </div>
              <div className={styles.field}><div className={styles.fieldHeading}><label htmlFor="catalog-description">Product description</label>
                <button className={styles.textButton} type="button" onClick={() => void copy(active.description, "Description")}>Copy description</button></div>
                <textarea id="catalog-description" rows={6} maxLength={2200} value={active.description} onChange={(event) => editResult({ description: event.target.value })} />
              </div>
              <div className={styles.field} key={activeCatalog}><div className={styles.fieldHeading}><label htmlFor="catalog-keywords">SEO keywords</label>
                <button type="button" className={styles.textButton} onClick={() => void copy(active.keywords.join(", "), "Keywords")}>Copy keywords</button></div>
                <textarea id="catalog-keywords" rows={3} aria-describedby="catalog-keyword-hint" maxLength={1600}
                  defaultValue={active.keywords.join(", ")} onChange={(event) => editResult({ keywords: event.target.value.split(",").map((word) => word.trim()).filter(Boolean) })} />
                <p className={styles.help} id="catalog-keyword-hint">Separate keywords with commas.</p>
              </div>
            </div>
            <div className={styles.generateSettings}>
              <h3>Seller-provided attributes</h3>
              <p className={styles.help}>These facts belong to this generation. To update them, edit the product and generate again.</p>
              <FactList product={active.product} />
            </div>
          </div>
          {notice && <p className={styles.help} role="status">{notice}</p>}
          {copyError && <p className={styles.error} role="alert">{copyError}</p>}
          {catalogs.some(({ title, description, keywords }) => !title.trim() || !description.trim() || !keywords.length) &&
            <p className={styles.error} role="status">Complete the title, description and keywords on each variation before exporting.</p>}
        </div>
        {footer(2, <button type="button" className={styles.primary} disabled={catalogs.some(({ title, description, keywords }) => !title.trim() || !description.trim() || !keywords.length)}
          onClick={download}>Download CSV</button>)}
      </>}
    </section>
  </div>;
}
