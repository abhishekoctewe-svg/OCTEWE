"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useWorkspaceAuth } from "@/components/workspace-auth-provider";
import { WorkspaceIcon } from "@/components/workspace-navigation";
import { removeImageBackground } from "@/lib/background-removal";
import {
  clearShippingHistory, deleteShippingHistory, getShippingHistoryBatch, listShippingHistory,
  MAX_HISTORY_BATCHES, MAX_HISTORY_BYTES, saveShippingHistory, type HistoryImage,
  type ShippingHistoryBatch, type ShippingHistoryEntry,
} from "@/lib/shipping-history";
import { InvalidCutoutError, MAX_VARIATIONS, prepareShippingImage, renderShippingVariations, type ImageMode } from "@/lib/shipping-images";
import { createClient } from "@/lib/supabase/client";
import styles from "./shipping.module.css";

type PreparedUpload = Awaited<ReturnType<typeof prepareShippingImage>>;
type BatchSetup = Pick<ShippingHistoryBatch, "id" | "createdAt" | "cutout" | "treatment">;

function useBlobUrl(blob?: Blob) {
  const [entry, setEntry] = useState<{ blob: Blob; url: string }>();
  useEffect(() => {
    const url = blob && URL.createObjectURL(blob);
    let active = true;
    queueMicrotask(() => {
      if (active) setEntry(blob && url ? { blob, url } : undefined);
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [blob]);
  return entry && entry.blob === blob ? entry.url : undefined;
}

function filename(image: HistoryImage) {
  const extension = image.mimeType === "image/png" ? "png" : image.mimeType === "image/webp" ? "webp" : "jpg";
  return `octewe-variation-${String(image.variation).padStart(2, "0")}.${extension}`;
}

function startDownload(href: string, name: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  startDownload(url, name);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function ResultImage({ image, full = false }: { image: HistoryImage; full?: boolean }) {
  const url = useBlobUrl(full ? image.blob : image.thumbnail ?? image.blob) ?? image.dataUrl;
  return url && <Image unoptimized src={url} alt={image.title ?? `Variation ${image.variation}`}
    width={full ? 1024 : 240} height={full ? 1024 : 240} />;
}

export default function ShippingOptimizerClient({ userId }: { userId: string }) {
  const workspaceUser = useWorkspaceAuth();
  const active = useRef(false);
  const operation = useRef<"upload" | "generation" | "history" | "zip" | null>(null);
  const controller = useRef<AbortController | null>(null);
  const setup = useRef<BatchSetup | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [viewing, setViewing] = useState<HistoryImage>();
  const [file, setFile] = useState<File>();
  const [prepared, setPrepared] = useState<PreparedUpload>();
  const preview = useBlobUrl(prepared?.source);
  const [mode, setMode] = useState<ImageMode>("product");
  const [removeBackground, setRemoveBackground] = useState(true);
  const [count, setCount] = useState(5);
  const [images, setImages] = useState<HistoryImage[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState<typeof operation.current>(null);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [history, setHistory] = useState<ShippingHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const selectedImages = images.filter((image) => selected.includes(image.id));

  useEffect(() => {
    const auth = createClient().auth;
    let mounted = true;
    active.current = workspaceUser.id === userId;
    const { data: { subscription } } = auth.onAuthStateChange((event, session) => {
      if (!mounted || !(event === "SIGNED_OUT" || !session || session.user.id !== userId)) return;
      active.current = false;
      controller.current?.abort();
      setHistory([]);
      setImages([]);
      setSelected([]);
      setViewing(undefined);
      setFile(undefined);
      setPrepared(undefined);
      dialog.current?.close();
    });
    function cancelOnLeave() {
      controller.current?.abort();
    }

    window.addEventListener("pagehide", cancelOnLeave);
    if (active.current) {
      listShippingHistory(userId)
        .then((entries) => { if (mounted && active.current) setHistory(entries); })
        .catch(() => { if (mounted && active.current) setHistoryError("Local history is unavailable in this browser."); })
        .finally(() => { if (mounted && active.current) setHistoryLoading(false); });
    }
    return () => {
      mounted = false;
      active.current = false;
      controller.current?.abort();
      subscription.unsubscribe();
      window.removeEventListener("pagehide", cancelOnLeave);
    };
  }, [userId, workspaceUser.id]);

  function begin(kind: NonNullable<typeof operation.current>) {
    if (!active.current || operation.current) return false;
    operation.current = kind;
    setBusy(kind);
    return true;
  }

  function finish() {
    operation.current = null;
    if (active.current) setBusy(null);
  }

  async function verifyHistoryAccount() {
    const { data: { user }, error: authError } = await createClient().auth.getUser();
    if (authError || user?.id !== userId || !active.current) throw new Error("The current account could not be verified.");
  }

  async function refreshHistory() {
    const entries = await listShippingHistory(userId);
    if (active.current) setHistory(entries);
  }

  function resetResults() {
    setup.current = null;
    setImages([]);
    setSelected([]);
    setError("");
    setNotice("");
    setProgress("");
  }

  async function upload(nextFile?: File) {
    if (!nextFile || !begin("upload")) return;
    setError("");
    try {
      const image = await prepareShippingImage(nextFile);
      if (!active.current) return;
      resetResults();
      setFile(nextFile);
      setPrepared(image);
    } catch (cause) {
      if (active.current) setError(cause instanceof Error ? cause.message : "This image could not be opened.");
    } finally {
      finish();
    }
  }

  async function generate() {
    if (!file || !begin("generation")) return;
    const task = new AbortController();
    controller.current = task;
    const { signal } = task;
    const continuing = images.length > 0 && images.length < count && setup.current;
    const completed = continuing ? [...images] : [];
    const batch = continuing || { id: crypto.randomUUID(), createdAt: Date.now() };
    const sourceFile = file;
    let savedCount = completed.length;
    let saveError = false;
    let generationError: string | undefined;

    setError("");
    setNotice("");
    setProgress("Preparing image…");

    async function saveProgress() {
      if (!active.current || savedCount === completed.length) return;
      try {
        await verifyHistoryAccount();
        await saveShippingHistory(userId, {
          ...batch, fileName: sourceFile.name, originalFile: sourceFile, mode,
          variationCount: count, images: completed,
        });
        savedCount = completed.length;
        saveError = false;
      } catch {
        saveError = true;
      }
    }

    try {
      const upload = prepared ?? await prepareShippingImage(sourceFile);
      signal.throwIfAborted();
      setPrepared(upload);
      const wantsCutout = mode === "product" && removeBackground;
      let cutout = continuing ? batch.cutout : undefined;
      let useCutout = !!cutout;
      if (wantsCutout && !cutout && (!continuing || batch.treatment !== "original")) {
        try {
          cutout = await removeImageBackground(upload.source, signal, setProgress);
          useCutout = true;
        } catch (cause) {
          signal.throwIfAborted();
          if (continuing) throw new Error("The cutout is unavailable. Download completed images or start a new batch with background removal off.");
          const reason = cause instanceof Error ? cause.message : "Background removal was unavailable.";
          setNotice(`${reason} These variations keep the original scene.`);
        }
      }

      const render = () => renderShippingVariations({
        source: useCutout && cutout ? cutout : upload.source,
        cutout: useCutout, mode, start: completed.length, total: count, signal,
        onImage: async (variation, blob, thumbnail) => {
          if (!active.current) return;
          const result: HistoryImage = {
            id: `${batch.id}-${variation}`, variation, mimeType: blob.type,
            title: `Variation ${variation}`, blob, thumbnail,
          };
          batch.treatment = useCutout ? "cutout" : "original";
          batch.cutout = useCutout ? cutout : undefined;
          setup.current = batch;
          if (!continuing && completed.length === 0) setSelected([]);
          completed.push(result);
          setImages([...completed]);
          setProgress(`Created ${completed.length} of ${count} variations.`);
          if (completed.length % 8 === 0 && completed.length < count) await saveProgress();
        },
      });
      setProgress("Creating variations…");
      try {
        await render();
      } catch (cause) {
        if (!(cause instanceof InvalidCutoutError) || continuing) throw cause;
        useCutout = false;
        setNotice("The cutout could not be used. These variations keep the original scene.");
        await render();
      }
    } catch (cause) {
      if (!signal.aborted) {
        generationError = cause instanceof Error ? cause.message : "Generation stopped unexpectedly.";
      }
    } finally {
      if (active.current) {
        setProgress(signal.aborted ? "Stopping and saving completed images…" : "Finishing batch…");
        if (completed.length > savedCount) await saveProgress();
        if (completed.length && !saveError) {
          await refreshHistory().catch(() => {
            if (active.current) setHistoryError("History saved. Reload to refresh the history list.");
          });
        }
        if (active.current) {
          if (saveError) setHistoryError("This batch could not be saved locally. Download your images to keep them.");
          else if (completed.length) setHistoryError("");
          if (generationError) setError(generationError);
          if (completed.length < count && (signal.aborted || generationError)) {
            setProgress(completed.length
              ? `Stopped after ${completed.length} of ${count}. Continue when ready.`
              : "No new variations were created.");
          } else {
            setProgress(`${completed.length} variation${completed.length === 1 ? "" : "s"} ready.`);
          }
        }
      }
      controller.current = null;
      finish();
    }
  }

  async function historyAction(action: "open" | "delete" | "clear", id?: string) {
    if (action === "clear" && !window.confirm("Delete all saved batches on this browser?")) return;
    if (action === "delete" && !window.confirm("Delete this saved batch?")) return;
    if (!begin("history")) return;
    setHistoryError("");
    try {
      await verifyHistoryAccount();
      if (action === "open" && id) {
        const batch = await getShippingHistoryBatch(userId, id);
        if (!active.current) return;
        if (!batch) {
          await refreshHistory();
          throw new Error("This batch was removed from local history.");
        }
        resetResults();
        const { createdAt, treatment, cutout } = batch;
        setup.current = { id: batch.id, createdAt, treatment, cutout };
        const restored = new File([batch.originalFile], batch.fileName, { type: batch.originalFile.type });
        setFile(restored);
        setPrepared(undefined);
        setMode(batch.mode);
        setRemoveBackground(batch.mode === "product" && batch.treatment !== "original");
        setCount(batch.variationCount);
        setImages(batch.images);
        setProgress("Saved batch restored.");
        document.getElementById("shipping-workspace")?.scrollIntoView({ block: "start" });
        const source = await prepareShippingImage(restored).catch(() => undefined);
        if (active.current) setPrepared(source);
      } else {
        if (action === "clear") await clearShippingHistory(userId);
        else if (id) await deleteShippingHistory(userId, id);
        if (action === "clear" || setup.current?.id === id) {
          resetResults();
          setFile(undefined);
          setPrepared(undefined);
        }
        await refreshHistory();
      }
    } catch (cause) {
      if (active.current) setHistoryError(cause instanceof Error ? cause.message : "Could not update local history.");
    } finally {
      finish();
    }
  }

  async function exportImages(targets: HistoryImage[], all = false) {
    if (!targets.length || !begin("zip")) return;
    setError("");
    try {
      if (!all && targets.length === 1) {
        const image = targets[0];
        if (image.blob) downloadBlob(image.blob, filename(image));
        else startDownload(image.dataUrl, filename(image));
        return;
      }
      const { Zip, ZipPassThrough } = await import("fflate");
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      const zip = new Zip((failure, chunk) => {
        if (failure) throw failure;
        chunks.push(new Uint8Array(chunk));
      });
      for (const image of targets) {
        if (!active.current) return;
        const data = image.blob ? await image.blob.arrayBuffer() : await (await fetch(image.dataUrl)).arrayBuffer();
        const entry = new ZipPassThrough(filename(image));
        zip.add(entry);
        entry.push(new Uint8Array(data), true);
      }
      zip.end();
      if (active.current) downloadBlob(new Blob(chunks, { type: "application/zip" }), `octewe-${all ? "all" : "selected"}-variations.zip`);
    } catch {
      if (active.current) setError("Could not prepare the download. Your results are still available.");
    } finally {
      finish();
    }
  }

  if (workspaceUser.id !== userId) return null;
  return (
    <div className={styles.page}>
      <section className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[1.5px] text-[color:var(--feature-text-3285a5)]">
            <span className="h-2 w-2 rounded-full bg-[#3285A5]" />
            SHIPPING OPTIMIZER
          </div>

          <h2 className="text-[28px] font-semibold tracking-tight text-[color:var(--feature-text-20242a)] sm:text-[34px]">
            Find the smarter listing image.
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-[color:var(--feature-text-68737d)]">
            Prepare up to {MAX_VARIATIONS} listing image variations in your browser.
            Preview the results and download the ones you want to use.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] px-4 py-3 text-xs text-[color:var(--feature-text-68737d)]">
          <span className="h-2 w-2 rounded-full bg-[#3285A5]" />
          Marketplace automation paused
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[var(--feature-border-dce5e9)] bg-[var(--feature-bg-ffffff)] shadow-sm">
        <div className="grid gap-6 bg-[var(--feature-bg-f0f6f8)] p-5 sm:p-7 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:p-9">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#3285A5]/36 bg-[var(--feature-bg-ffffff)] px-3 py-1.5 text-[11px] font-medium text-[color:var(--feature-text-286e89)]">
              <span>✦</span> PRODUCT PHOTOGRAPHY
            </div>

            <h3 className="max-w-xl text-2xl font-semibold leading-tight tracking-tight text-[color:var(--feature-text-20242a)] sm:text-3xl">
              Better product presentation.
              <span className="block text-[color:var(--feature-text-3285a5)]">
                Original product photos.
              </span>
            </h3>

            <p className="mt-3 max-w-lg text-sm leading-6 text-[color:var(--feature-text-68737d)]">
              Choose a product or model-worn photo, then review each variation against the original before using it.
            </p>

            <div className="mt-5 flex flex-wrap gap-2 text-xs text-[color:var(--feature-text-53616b)]">
              <span className="rounded-lg bg-[var(--feature-bg-ffffff)] px-3 py-2">01 · Upload</span>
              <span className="rounded-lg bg-[var(--feature-bg-ffffff)] px-3 py-2">02 · Prepare</span>
              <span className="rounded-lg bg-[var(--feature-bg-ffffff)] px-3 py-2">03 · Generate</span>
              <span className="rounded-lg bg-[var(--feature-bg-ffffff)] px-3 py-2">04 · Download</span>
            </div>
          </div>

          <div aria-hidden="true" className="flex min-h-[190px] items-center justify-center rounded-xl border border-[var(--feature-border-dce5e9)] bg-[var(--feature-bg-ffffff)] p-5">
            <div className="grid w-full max-w-[330px] grid-cols-3 gap-3">
              {[0, 1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="flex aspect-square items-center justify-center rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f6f8f9)]"
                >
                  <svg
                    viewBox="0 0 64 64"
                    className="h-12 w-12 text-[color:var(--feature-text-3285a5)]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path
                      d="M18 24 32 16l14 8v22H18zM18 24l14 8 14-8M32 32v14M24 20l14 8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              ))}

              <div className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-[#3285A5]/40 bg-[#3285A5]/5 text-xl font-semibold text-[color:var(--feature-text-3285a5)]">
                +
              </div>
            </div>


          </div>
        </div>
      </section>

      <div className={styles.workspace} id="shipping-workspace">
        <section className={styles.panel} aria-labelledby="shipping-upload">
          <header className={styles.sectionHeader}>
            <div>
              <p className={styles.step}>STEP 01</p>
              <h2 id="shipping-upload">Upload product image</h2>
              <p>Use a clear photo of the exact item you sell.</p>
            </div>
            <span className={styles.badge}>Original photo</span>
          </header>
          <div className={styles.upload} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
            event.preventDefault();
            void upload(event.dataTransfer.files[0]);
          }}>
            <input ref={fileInput} type="file" aria-label="Upload product image" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
              className="sr-only" tabIndex={-1} disabled={!!busy} onChange={(event) => {
                const next = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                void upload(next);
              }} />
            {preview && <Image className={styles.original} unoptimized src={preview} alt="Original product photo" width={480} height={300} />}
            <button type="button" className={styles.secondary} disabled={!!busy} onClick={() => fileInput.current?.click()}>
              {busy === "upload" ? "Checking image…" : file ? "Replace image" : "Choose image"}
            </button>
            {!file && <p>Drop a PNG, JPEG or WebP · up to 20 MiB and 24 MP</p>}
          </div>
          {file && <div className={styles.file}>
            <span title={file.name}>{file.name}{prepared && <small>{prepared.width} × {prepared.height}</small>}</span>
            <button className={styles.textButton} type="button" disabled={!!busy} onClick={() => {
              resetResults(); setFile(undefined); setPrepared(undefined);
            }}>Remove</button>
          </div>}

          <fieldset className={styles.options} disabled={!!busy}>
            <legend>Image mode</legend>
            <div className={styles.modes}>
              {(["product", "model"] as const).map((value) => <label className={styles.mode} key={value}>
                <input type="radio" name="shipping-mode" checked={mode === value} onChange={() => {
                  resetResults(); setMode(value);
                }} />
                <span><strong>{value === "product" ? "Product" : "Model-worn"}</strong>
                  <small>{value === "product" ? "Isolated items and studio backgrounds" : "Keep the full photo and vary the framing"}</small></span>
              </label>)}
            </div>
            {mode === "product" && <label className={styles.check}>
              <input type="checkbox" checked={removeBackground} onChange={(event) => {
                resetResults(); setRemoveBackground(event.target.checked);
              }} />
              <span>Remove background when supported</span>
            </label>}
          </fieldset>

          <div className={styles.quantity}>
            <label htmlFor="shipping-count">Variations <output>{count}</output></label>
            <input id="shipping-count" type="range" min={1} max={MAX_VARIATIONS} value={count}
              disabled={!!busy} onChange={(event) => {
                const next = Number(event.target.value);
                if (next < images.length) resetResults();
                setCount(next);
              }} />
            <span>1–{MAX_VARIATIONS} · 1024 × 1024</span>
          </div>
          <div className={styles.generate}>
            {busy === "generation" ? <button type="button" className={styles.secondary}
              onClick={() => controller.current?.abort()}>Cancel generation</button>
              : <button type="button" className={styles.primary} disabled={!file || !!busy} onClick={generate}>
                {images.length && images.length < count ? `Continue generation (${images.length}/${count})`
                  : images.length ? "Generate again" : `Generate ${count} variation${count === 1 ? "" : "s"}`}
              </button>}
          </div>
          <p className={styles.hint}>Processing stays in this browser. Review the result against the item you sell.</p>
          <a className={styles.textButton} href="#shipping-history"><WorkspaceIcon name="history" size={17} /> View history</a>
          <div className={styles.progressArea} role="status">
            {busy === "generation" && <progress aria-label="Generation progress" value={images.length < count ? images.length : undefined} max={count} />}
            {progress && <p>{progress}</p>}
          </div>
          {notice && <p className={styles.notice} role="status">{notice}</p>}
          {error && <p className={styles.error} role="alert">{error}</p>}
        </section>

        <section className={styles.panel} aria-labelledby="shipping-results">
          <header className={styles.sectionHeader}>
            <div><p className={styles.step}>STEP 02</p><h2 id="shipping-results">Generated image variations</h2><p>Preview and select the images to download.</p></div>
            <span className={styles.badge}>{images.length}/{count} ready</span>
          </header>
          {images.length ? <>
            <div className={styles.toolbar}>
              <label className={styles.check}><input type="checkbox" checked={selected.length === images.length}
                onChange={() => setSelected(selected.length === images.length ? [] : images.map(({ id }) => id))} />
                Select all <small>({selected.length})</small></label>
              <div>
                <button className={styles.secondary} type="button" disabled={!!busy || !selected.length} onClick={() => exportImages(selectedImages)}>Download selected</button>
                <button className={styles.primary} type="button" disabled={!!busy} onClick={() => exportImages(images, true)}>
                  {busy === "zip" ? "Preparing download…" : "Download all ZIP"}
                </button>
              </div>
            </div>
            <div className={styles.results}>
              {images.map((image) => <article className={styles.result} key={image.id}>
                <button type="button" className={styles.resultPreview} aria-label={`Preview variation ${image.variation}`} onClick={() => {
                  setViewing(image); dialog.current?.showModal();
                }}>
                  <ResultImage image={image} />
                </button>
                <div className={styles.resultFooter}>
                  <label className={styles.check}><input type="checkbox" checked={selected.includes(image.id)}
                    aria-label={`Select variation ${image.variation}`}
                    onChange={() => setSelected((prev) => prev.includes(image.id) ? prev.filter((id) => id !== image.id) : [...prev, image.id])} />
                    <span>Variation {image.variation}</span>
                  </label>
                  <button type="button" className={styles.textButton} disabled={!!busy} onClick={() => exportImages([image])}
                    aria-label={`Download variation ${image.variation}`}>Download</button>
                </div>
              </article>)}
            </div>
          </> : <div className={styles.empty}>
            <div className="mb-5 grid w-full max-w-[310px] grid-cols-3 gap-2" aria-hidden="true">
              {Array.from({ length: 6 }, (_, index) => <span key={index} className="grid aspect-square place-items-center rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] text-[color:var(--feature-text-cbd0d6)]">▧</span>)}
            </div>
            <strong>{busy === "generation" ? "Creating your variations" : "No variations yet"}</strong>
            <p>{busy === "generation" ? "Completed images will appear here." : "Choose a photo and generate a set to preview here."}</p>
          </div>}
          <div className="mt-5 rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f8fafb)] p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold">Meesho shipping comparison</h3>
              <span className={styles.badge}>Paused</span>
            </div>
            <p className={styles.hint}>Marketplace comparison is unavailable. Image generation and downloads remain available.</p>
            <div className="my-3 grid grid-cols-2 gap-3 text-xs">
              {["Lowest observed estimate", "Highest observed estimate"].map((label) => <div key={label} className="rounded-lg bg-[var(--feature-bg-ffffff)] p-3">
                <p className="text-[color:var(--feature-text-89949d)]">{label}</p>
                <span className="mt-1 block text-base">—</span>
              </div>)}
            </div>
            <button type="button" disabled className={styles.primary}>Shipping comparison unavailable</button>
          </div>
        </section>
      </div>

      <section id="shipping-history" className={styles.panel} aria-labelledby="shipping-history-title">
        <header className={styles.sectionHeader}>
          <div><h2 id="shipping-history-title">Generation history</h2>
            <p>Up to {MAX_HISTORY_BATCHES} batches or {MAX_HISTORY_BYTES / 1024 ** 2} MiB per account on this browser. Clearing site data removes your saved batches.</p></div>
          <button className={styles.textButton} type="button" disabled={!!busy || !history.length} onClick={() => historyAction("clear")}>Clear all</button>
        </header>
        {historyError && <p className={styles.error} role="alert">{historyError}</p>}
        {historyLoading ? <p className={styles.hint}>Loading local history…</p>
          : history.length ? <ul className={styles.history}>
            {history.map((batch) => <li key={batch.id}>
              <div><strong>{batch.fileName}</strong><small>{batch.imageCount}/{batch.variationCount} images · {batch.mode === "model" ? "Model-worn" : "Product"} · {new Date(batch.createdAt).toLocaleString()}</small></div>
              <div><button className={styles.secondary} type="button" disabled={!!busy} onClick={() => historyAction("open", batch.id)}>Open batch</button>
                <button className={styles.textButton} type="button" disabled={!!busy} onClick={() => historyAction("delete", batch.id)}
                  aria-label={`Delete batch ${batch.fileName}`}>Delete</button></div>
            </li>)}
          </ul> : <p className={styles.hint}>No saved batches on this browser yet.</p>}
      </section>

      <p className={styles.disclosure}>Marketplace automation is paused. Shipping charges are determined by the marketplace and shipment.</p>
      <dialog className={styles.dialog} ref={dialog} onClose={() => setViewing(undefined)} aria-labelledby="shipping-preview-title">
        <form method="dialog">
          <header className={styles.sectionHeader}><h2 id="shipping-preview-title">Variation {viewing?.variation}</h2>
            <button className={styles.secondary} value="close">Close</button></header>
          {viewing && <ResultImage image={viewing} full />}
        </form>
      </dialog>
    </div>
  );
}
