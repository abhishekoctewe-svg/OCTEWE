"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useWorkspaceAuth } from "@/components/workspace-auth-provider";
import {
  saveShippingHistory,
  getShippingHistory,
  deleteShippingHistory,
  clearShippingHistory,
  type ShippingHistoryBatch,
} from "@/lib/shipping-history";

async function removeImageBackground(
  file: File,
  onProgress?: (message: string) => void,
): Promise<HTMLCanvasElement> {
  const engine = await import("@/lib/background-removal");
  return engine.removeImageBackground(file, onProgress);
}

type GeneratedImage = {
  id: string;
  variation: number;
  title?: string;
  mimeType: string;
  sizeBytes?: number;
  dataUrl: string;
};

// Keep disabled until marketplace permission and compliance review.
const MARKETPLACE_SHIPPING_TEST_ENABLED = false;

type ShippingResult = {
  status: "testing" | "verified" | "observed" | "unverified";
  charge?: number;
  error?: string;
};

export default function ShippingOptimizerClient({
  userId,
}: {
  userId: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const historyBatchRef = useRef<{
    id: string;
    createdAt: number;
  } | null>(null);

  const [historyMessage, setHistoryMessage] = useState("");
  const [history, setHistory] = useState<ShippingHistoryBatch[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const workspaceUser = useWorkspaceAuth();
  const identityMatches = workspaceUser.id === userId;
  const [accountValid, setAccountValid] = useState(identityMatches);
  const accountActiveRef = useRef(identityMatches);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((event, session) => {
        if (
          event === "SIGNED_OUT" ||
          (session && session.user.id !== userId)
        ) {
          accountActiveRef.current = false;
          setAccountValid(false);
          setHistory([]);
          setImages([]);
          window.location.replace("/login?next=/shipping-optimizer");
        }
      });

    accountActiveRef.current = identityMatches;
    setAccountValid(identityMatches);

    if (!identityMatches) {
      window.location.replace("/login?next=/shipping-optimizer");
    }

    return () => {
      active = false;
      accountActiveRef.current = false;
      subscription.unsubscribe();
    };
  }, [userId, identityMatches]);

  useEffect(() => {
    if (!accountValid) return;

    let active = true;
    setHistoryLoading(true);

    getShippingHistory(userId)
      .then((batches) => {
        if (active) setHistory(batches);
      })
      .catch(() => {
        if (active) {
          setHistoryError("Could not load local history.");
        }
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, accountValid]);

  async function refreshHistory() {
    const batches = await getShippingHistory(userId);

    if (accountActiveRef.current) {
      setHistory(batches);
    }
  }

  async function verifyHistoryAccount() {
    const supabase = createClient();
    const { data: { user }, error } =
      await supabase.auth.getUser();

    if (
      error ||
      user?.id !== userId ||
      !accountActiveRef.current
    ) {
      throw new Error("Account verification failed.");
    }
  }

  function openHistoryBatch(batch: ShippingHistoryBatch) {
    if (
      !accountActiveRef.current ||
      loading || shippingTesting ||
      zipDownloading || historyBusy
    ) return;

    const restoredFile = new File(
      [batch.originalFile],
      batch.fileName,
      { type: batch.originalFile.type }
    );

    historyBatchRef.current = {
      id: batch.id,
      createdAt: batch.createdAt,
    };

    setFile(restoredFile);
    setPreview(URL.createObjectURL(restoredFile));
    setCompositionMode(batch.mode);
    setVariationCount(batch.variationCount);
    setImages(batch.images);
    setSelectedIds([]);
    setShippingResults({});
    setShippingProgress("");
    setProgress("");
    setError("");
    setHistoryMessage("Previous generation restored.");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeHistoryBatch(id: string) {
    if (
      !accountActiveRef.current ||
      historyBusy || loading ||
      shippingTesting || zipDownloading
    ) return;

    if (!window.confirm("Delete this saved generation?")) return;

    setHistoryBusy(true);
    setHistoryError("");

    try {
      await verifyHistoryAccount();
      await deleteShippingHistory(userId, id);

      if (historyBatchRef.current?.id === id) {
        historyBatchRef.current = null;
      }

      await refreshHistory();
    } catch {
      setHistoryError("Could not delete this generation.");
    } finally {
      setHistoryBusy(false);
    }
  }

  async function removeAllHistory() {
    if (
      !accountActiveRef.current ||
      historyBusy || loading ||
      shippingTesting || zipDownloading
    ) return;

    if (!window.confirm("Delete all saved generations? This cannot be undone.")) return;

    setHistoryBusy(true);
    setHistoryError("");

    try {
      await verifyHistoryAccount();
      await clearShippingHistory(userId);
      historyBatchRef.current = null;
      await refreshHistory();
    } catch {
      setHistoryError("Could not clear generation history.");
    } finally {
      setHistoryBusy(false);
    }
  }
  const [preview, setPreview] = useState("");

  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [zipDownloading, setZipDownloading] = useState(false);

  const selectedImages = images.filter(
    (image) => selectedIds.includes(image.id)
  );

  const allSelected =
    images.length > 0 &&
    selectedImages.length === images.length;

  function toggleImageSelection(id: string) {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  function toggleAllImages() {
    setSelectedIds(
      allSelected ? [] : images.map((image) => image.id)
    );
  }

  async function downloadImagesZip(selectedOnly: boolean) {
    const targets = selectedOnly ? selectedImages : images;

    if (!targets.length || zipDownloading || loading) return;

    setZipDownloading(true);
    setError("");

    try {
      const files: Record<string, Uint8Array> = {};

      for (const image of targets) {
        const response = await fetch(image.dataUrl);
        if (!response.ok) {
          throw new Error("Could not read generated image.");
        }

        const buffer = await response.arrayBuffer();

        const extension =
          image.mimeType === "image/png" ? "png" :
          image.mimeType === "image/webp" ? "webp" : "jpg";

        const name =
          `octewe-variation-${String(image.variation).padStart(2, "0")}.${extension}`;

        files[name] = new Uint8Array(buffer);
      }

      const { zipSync } = await import("fflate");
      const zipped = zipSync(files, { level: 0 });

      const blob = new Blob(
        [new Uint8Array(zipped)],
        { type: "application/zip" }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, "-");

      link.href = url;
      link.download =
        `octewe-${selectedOnly ? "selected" : "all"}-${timestamp}.zip`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 10000);

    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not create ZIP download."
      );
    } finally {
      setZipDownloading(false);
    }
  }
  const [variationCount, setVariationCount] = useState(5);

  const [compositionMode, setCompositionMode] =
    useState<"product" | "model">("product");

  function changeCompositionMode(mode: "product" | "model") {
    if (loading || shippingTesting || zipDownloading) return;
    if (mode === compositionMode) return;

    historyBatchRef.current = null;
    setHistoryMessage("");
    setCompositionMode(mode);
    setImages([]);
    setSelectedIds([]);
    setShippingResults({});
    setShippingProgress("");
    setProgress("");
    setError("");
  }
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const [shippingResults, setShippingResults] = useState<Record<string, ShippingResult>>({});
  const [shippingTesting, setShippingTesting] = useState(false);
  const [shippingProgress, setShippingProgress] = useState("");

  const observedCharges = images
    .map((image) => shippingResults[image.id])
    .filter((result) => result?.status === "observed" && typeof result.charge === "number")
    .map((result) => result.charge as number);

  const lowestCharge = observedCharges.length ? Math.min(...observedCharges) : null;
  const highestCharge = observedCharges.length ? Math.max(...observedCharges) : null;

  async function testShippingCharges() {
    if (!MARKETPLACE_SHIPPING_TEST_ENABLED) {
      setError("Automated marketplace testing is temporarily unavailable.");
      return;
    }

    if (!accountActiveRef.current) return;

    if (shippingTesting || loading || images.length === 0) return;

    const runtime = (
      window as typeof window & {
        chrome?: {
          runtime?: {
            sendMessage?: (
              extensionId: string,
              message: unknown,
              callback: (response: unknown) => void
            ) => void;
            lastError?: { message?: string };
          };
        };
      }
    ).chrome?.runtime;

    if (!runtime?.sendMessage) {
      setError("Octewe Chrome extension is unavailable.");
      return;
    }

    const pendingImages = images.filter(
      (image) => shippingResults[image.id]?.status !== "observed"
    );

    const retryMode =
      pendingImages.length > 0 &&
      pendingImages.length < images.length;

    const testImages =
      pendingImages.length > 0 ? pendingImages : images;

    setShippingTesting(true);

    if (pendingImages.length === 0) {
      setShippingResults({});
    }

    setShippingProgress("");
    setError("");

    const extensionId = "edbhiidlnbengemedfblhejdbkaoeccl";

    try {
      for (let index = 0; index < testImages.length; index++) {
        const image = testImages[index];

        setShippingProgress(
          `${retryMode ? "Retrying" : "Testing"} image ${index + 1} of ${testImages.length}...`
        );
        setShippingResults((previous) => ({
          ...previous,
          [image.id]: { status: "testing" },
        }));

        try {
          const response = await new Promise<{
            success?: boolean;
            shippingCharge?: number;
              verification?: "observed" | "verified";
            error?: string;
          }>((resolve, reject) => {
            runtime.sendMessage!(
              extensionId,
              {
                type: "OCTEWE_SHIPPING_TEST",
                image: {
                  dataUrl: image.dataUrl,
                  type: image.mimeType,
                  name: `octewe-shipping-${image.variation}.jpg`,
                },
              },
              (rawResponse) => {
                if (runtime.lastError) {
                  reject(new Error(runtime.lastError.message || "Extension connection failed."));
                  return;
                }
                resolve((rawResponse || {}) as {
                  success?: boolean;
                  shippingCharge?: number;
              verification?: "observed" | "verified";
                  error?: string;
                });
              }
            );
          });

          if (
            response.success !== true ||
              response.verification !== "observed" ||
            typeof response.shippingCharge !== "number" ||
            !Number.isFinite(response.shippingCharge) ||
            response.shippingCharge < 0
          ) {
            throw new Error(response.error || "Shipping estimate unavailable.");
          }

          setShippingResults((previous) => ({
            ...previous,
            [image.id]: { status: "observed", charge: response.shippingCharge },
          }));
        } catch (cause) {
          const message = cause instanceof Error ? cause.message : String(cause);

          setShippingResults((previous) => ({
            ...previous,
            [image.id]: { status: "unverified", error: message },
          }));

          if (/extension|receiving end|connection|supplier tab/i.test(message)) {
            setError(message);
            break;
          }
        }
      }

      setShippingProgress("Shipping testing finished.");
    } finally {
      setShippingTesting(false);
    }
  }


  function selectFile(nextFile?: File) {
    if (!nextFile) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(nextFile.type)) {
      setError("Please select a PNG, JPG or WebP image.");
      return;
    }

    if (nextFile.size > 20 * 1024 * 1024) {
      setError("Image must be smaller than 20 MB.");
      return;
    }

    historyBatchRef.current = null;
    setHistoryMessage("");
    setFile(nextFile);
    setImages([]);
      setSelectedIds([]);
      setShippingResults({});
      setShippingProgress("");
    setProgress("");
    setError("");
    setPreview(URL.createObjectURL(nextFile));
  }

  async function generateImages() {
    if (
      !accountActiveRef.current ||
      !file || loading || shippingTesting ||
      zipDownloading || historyBusy
    ) return;

    const regenerate = images.length >= variationCount;
    const startIndex = regenerate ? 0 : images.length;

    if (regenerate || !historyBatchRef.current || startIndex === 0) {
      historyBatchRef.current = {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
      };
    }

    const batchMeta = historyBatchRef.current;
    const originalFile = file;
    const previousImages = regenerate ? [] : [...images];
    const generated: GeneratedImage[] = [];

    setHistoryMessage("");


    if (regenerate) {
      setImages([]);
      setSelectedIds([]);
      setShippingResults({});
      setShippingProgress("");
    }

    setLoading(true);
    setError("");

    try {
      const modelMode = compositionMode === "model";

      setProgress(
        modelMode
          ? "Preserving original model and garment composition..."
          : "Removing the product background with AI..."
      );

      const source = modelMode
        ? file
        : await removeImageBackground(file, setProgress);

      const bitmap = await createImageBitmap(source);

      try {

      const scan = document.createElement("canvas");
      const scanScale = Math.min(
        1,
        1024 / Math.max(bitmap.width, bitmap.height)
      );

      scan.width = Math.max(1, Math.round(bitmap.width * scanScale));
      scan.height = Math.max(1, Math.round(bitmap.height * scanScale));

      const scanContext = scan.getContext("2d", {
        willReadFrequently: true
      });

      if (!scanContext) {
        throw new Error("Could not analyse product boundaries.");
      }

      scanContext.drawImage(bitmap, 0, 0, scan.width, scan.height);

      const pixels = scanContext.getImageData(
        0, 0, scan.width, scan.height
      ).data;

      let left = scan.width;
      let top = scan.height;
      let right = -1;
      let bottom = -1;

      for (let y = 0; y < scan.height; y++) {
        for (let x = 0; x < scan.width; x++) {
          const alpha = pixels[(y * scan.width + x) * 4 + 3];

          if (alpha > 12) {
            left = Math.min(left, x);
            top = Math.min(top, y);
            right = Math.max(right, x);
            bottom = Math.max(bottom, y);
          }
        }
      }

      if (right < left || bottom < top) {
        throw new Error("No visible product detected.");
      }

      const padding = 4;

      const sourceX = modelMode ? 0 : Math.max(
        0,
        Math.floor((left - padding) / scanScale)
      );

      const sourceY = modelMode ? 0 : Math.max(
        0,
        Math.floor((top - padding) / scanScale)
      );

      const sourceRight = modelMode ? bitmap.width : Math.min(
        bitmap.width,
        Math.ceil((right + padding + 1) / scanScale)
      );

      const sourceBottom = modelMode ? bitmap.height : Math.min(
        bitmap.height,
        Math.ceil((bottom + padding + 1) / scanScale)
      );

      const sourceWidth = sourceRight - sourceX;
      const sourceHeight = sourceBottom - sourceY;
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 1024;

      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not create an image canvas.");

      

      const random = (min: number, max: number) =>
        min + Math.random() * (max - min);



      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";

      for (
        let index = startIndex;
        index < variationCount;
        index++
      ) {
        const hue = Math.round(random(0, 359));
        const saturation = modelMode ? random(0, 5) : random(5, 25);
        const lightness = modelMode ? random(95, 100) : random(88, 98);
        const targetSize = modelMode
          ? random(940, 1024)
          : random(740, 880);

        const scale = Math.min(
          targetSize / sourceWidth,
          targetSize / sourceHeight
        );

        const width = sourceWidth * scale;
        const height = sourceHeight * scale;

        const imageX = (1024 - width) / 2;
        const imageY = (1024 - height) / 2;

        context.clearRect(0, 0, 1024, 1024);

        const background = context.createLinearGradient(
          random(0, 1024),
          0,
          random(0, 1024),
          1024
        );

        background.addColorStop(
          0,
          `hsl(${hue}, ${saturation}%, ${lightness}%)`
        );

        background.addColorStop(
          1,
          `hsl(${hue}, ${saturation}%, ${Math.max(80, lightness - random(3, 10))}%)`
        );

        context.fillStyle = background;
        context.fillRect(0, 0, 1024, 1024);

        const glowX = random(180, 844);
        const glowY = random(100, 450);

        const glow = context.createRadialGradient(
          glowX, glowY, 0,
          glowX, glowY, 850
        );

        glow.addColorStop(0, "rgba(255,255,255,0.65)");
        glow.addColorStop(1, "rgba(255,255,255,0)");

        context.fillStyle = glow;
        context.fillRect(0, 0, 1024, 1024);

        if (!modelMode) {
        context.save();

        context.translate(
          imageX + width / 2,
          imageY + height + 6
        );

        context.scale(
          Math.max(1, width * 0.34),
          Math.max(1, height * 0.045)
        );

        const shadow = context.createRadialGradient(
          0, 0, 0,
          0, 0, 1
        );

        shadow.addColorStop(0, "rgba(0,0,0,0.15)");
        shadow.addColorStop(1, "rgba(0,0,0,0)");

        context.fillStyle = shadow;
        context.fillRect(-1, -1, 2, 2);
        context.restore();
        }

        context.drawImage(
          bitmap,
          sourceX,
          sourceY,
          sourceWidth,
          sourceHeight,
          imageX,
          imageY,
          width,
          height
        );

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (result) => result
              ? resolve(result)
              : reject(new Error("Could not export image variation.")),
            "image/jpeg",
            0.86
          );
        });

        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Could not read generated image."));
          reader.readAsDataURL(blob);
        });

        generated.push({
          id: `${Date.now()}-${index}`,
          variation: index + 1,
          title: modelMode
            ? `Model Variation ${index + 1}`
            : `Studio Variation ${index + 1}`,
          mimeType: "image/jpeg",
          sizeBytes: blob.size,
          dataUrl,
        });

        setImages((previous) => [...previous, generated[generated.length - 1]]);
        setProgress(`Created ${index + 1} of ${variationCount} image variations...`);
      }

      setProgress(`All ${variationCount} browser-generated variations are ready.`);
      } finally {
        bitmap.close();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating image variations."
      );
      setProgress("Completed images are preserved. You can retry the remaining variations.");
    } finally {
      try {
        if (generated.length > 0) {
          const supabase = createClient();

          const {
            data: { user },
            error: authError,
          } = await supabase.auth.getUser();

          if (authError || !user || user.id !== userId || !accountActiveRef.current) {
            throw new Error(
              "Account changed. History was not saved."
            );
          }

          const batch: ShippingHistoryBatch = {
            id: batchMeta.id,
            createdAt: batchMeta.createdAt,
            fileName: originalFile.name,
            originalFile,
            originalPreview: "",
            mode: compositionMode,
            variationCount,
            images: [...previousImages, ...generated],
          };

          if (!accountActiveRef.current) {
            throw new Error("Account is no longer active.");
          }

          await saveShippingHistory(userId, batch);

          try {
            await refreshHistory();
          } catch {
            setHistoryError("History saved, but the list could not refresh.");
          }

          setHistoryMessage(
            "Generation saved to your local history."
          );
        }
      } catch {
        setHistoryMessage(
          "History could not be saved. Download your images before leaving."
        );
      } finally {
        setLoading(false);
      }
    }
  }

  if (!accountValid || !identityMatches) return null;

  return (
    <>
      <main className="mx-auto w-full max-w-[1500px] space-y-7 px-4 py-7 sm:px-6 lg:px-8">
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
              Generate up to 40 browser-generated product presentation variations, test
              them on Meesho and compare the shipping charges actually displayed.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] px-4 py-3 text-xs text-[color:var(--feature-text-68737d)]">
            <span className="h-2 w-2 rounded-full bg-[#3285A5]" />
            Meesho testing integration in progress
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[var(--feature-border-dce5e9)] bg-[var(--feature-bg-ffffff)] shadow-sm">
          <div className="grid gap-6 bg-[var(--feature-bg-f0f6f8)] p-5 sm:p-7 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:p-9">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#3285A5]/36 bg-[var(--feature-bg-ffffff)] px-3 py-1.5 text-[11px] font-medium text-[color:var(--feature-text-286e89)]">
                <span>✦</span> AI PRODUCT PHOTOGRAPHY
              </div>

              <h3 className="max-w-xl text-2xl font-semibold leading-tight tracking-tight text-[color:var(--feature-text-20242a)] sm:text-3xl">
                Better product presentation.
                <span className="block text-[color:var(--feature-text-3285a5)]">
                  Observed shipping estimates.
                </span>
              </h3>

              <p className="mt-3 max-w-lg text-sm leading-6 text-[color:var(--feature-text-68737d)]">
                Your browser can create up to 40 product presentation variations,
                while keeping the actual product unchanged.
              </p>

              <div className="mt-5 flex flex-wrap gap-2 text-xs text-[color:var(--feature-text-53616b)]">
                <span className="rounded-lg bg-[var(--feature-bg-ffffff)] px-3 py-2">01 · Upload</span>
                <span className="rounded-lg bg-[var(--feature-bg-ffffff)] px-3 py-2">02 · Analyse</span>
                <span className="rounded-lg bg-[var(--feature-bg-ffffff)] px-3 py-2">03 · Generate</span>
                <span className="rounded-lg bg-[var(--feature-bg-ffffff)] px-3 py-2">04 · Test</span>
              </div>
            </div>

            <div className="flex min-h-[190px] items-center justify-center rounded-xl border border-[var(--feature-border-dce5e9)] bg-[var(--feature-bg-ffffff)] p-5">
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

        <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-2xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] p-5 shadow-sm sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[color:var(--feature-text-3285a5)]">
                  STEP 01
                </div>
                <h3 className="mt-1 text-xl font-semibold text-[color:var(--feature-text-20242a)]">
                  Upload product image
                </h3>
                <p className="mt-1 text-sm text-[color:var(--feature-text-68737d)]">
                  Use a clear photo of the exact item you sell.
                </p>
              </div>

              <span className="rounded-lg bg-[var(--feature-bg-f0f6f8)] px-2.5 py-1.5 text-[11px] text-[color:var(--feature-text-286e89)]">
                Original photo
              </span>
            </div>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={loading || shippingTesting || zipDownloading}
              className="mt-6 flex min-h-[250px] w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[var(--feature-border-cbd0d6)] bg-[var(--feature-bg-f8fafb)] p-4 text-center transition hover:border-[#3285A5] hover:bg-[var(--feature-bg-f0f6f8)]"
            >
              {preview ? (
                <Image
                  src={preview}
                  alt="Original product preview"
                  width={600}
                  height={600}
                  unoptimized
                  className="max-h-[225px] w-auto rounded-lg object-contain"
                />
              ) : (
                <>
                  <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--feature-bg-eaf3f6)] text-2xl text-[color:var(--feature-text-3285a5)]">
                    ↑
                  </span>
                  <span className="text-sm font-semibold text-[color:var(--feature-text-20242a)]">
                    Click to upload your product image
                  </span>
                  <span className="mt-2 text-xs text-[color:var(--feature-text-89949d)]">
                    PNG, JPG or WebP · Maximum 20 MB
                  </span>
                </>
              )}
            </button>

            <input
              ref={inputRef}
              disabled={loading || shippingTesting || zipDownloading}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(event) => selectFile(event.target.files?.[0])}
            />

            {file && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-[var(--feature-bg-f6f8f9)] px-3 py-2 text-xs text-[color:var(--feature-text-53616b)]">
                <span className="min-w-0 truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setPreview("");
                    setImages([]);
      setSelectedIds([]);
      setShippingResults({});
      setShippingProgress("");
                    setProgress("");
                    setError("");
                    if (inputRef.current) inputRef.current.value = "";
                  }}
                  disabled={loading || shippingTesting || zipDownloading}
                  className="shrink-0 text-[color:var(--feature-text-3285a5)] hover:underline disabled:opacity-40"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="mt-5">
              <div className="mb-2 text-xs font-semibold text-[color:var(--feature-text-20242a)]">
                Image composition mode
              </div>

              <div className="grid grid-cols-2 gap-2">
                {([
                  {
                    id: "product",
                    title: "Product",
                    description: "Studio backgrounds"
                  },
                  {
                    id: "model",
                    title: "Model-worn",
                    description: "Preserve original photo"
                  }
                ] as const).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    disabled={loading || shippingTesting || zipDownloading}
                    onClick={() => changeCompositionMode(mode.id)}
                    aria-pressed={compositionMode === mode.id}
                    style={{
                      fontSize: "12px",
                      lineHeight: "16px",
                      borderRadius: "9px",
                      padding: "10px 12px"
                    }}
                    className={`flex flex-col items-start border text-left transition disabled:opacity-50 ${
                      compositionMode === mode.id
                        ? "border-[#3285A5] bg-[var(--feature-bg-f0f6f8)]"
                        : "border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] hover:border-[var(--feature-border-cbd0d6)]"
                    }`}
                  >
                    <span className="font-semibold text-[color:var(--feature-text-20242a)]">
                      {mode.title}
                    </span>
                    <span className="mt-1 text-[10px] text-[color:var(--feature-text-68737d)]">
                      {mode.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[var(--feature-border-e5e9ec)] p-4">
              <div className="flex flex-col gap-3">
                <span className="text-sm font-semibold text-[color:var(--feature-text-20242a)]">
                  Image variations
                </span>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min={1}
                    max={40}
                    step={1}
                    value={variationCount}
                    disabled={loading || shippingTesting || zipDownloading}
                    onChange={(event) => setVariationCount(Number(event.target.value))}
                    className="h-2 min-w-0 flex-1 cursor-pointer accent-[#3285A5]"
                    aria-label="Number of image variations"
                  />
                  <span className="min-w-[76px] text-right text-base font-bold tabular-nums text-[color:var(--feature-text-20242a)]">
                    {variationCount} images
                  </span>
                </div>
              </div>
            </div>

            {progress && (
              <p className="mt-4 text-xs leading-5 text-[color:var(--feature-text-286e89)]" aria-live="polite">
                {progress}
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-lg bg-[var(--feature-error-bg)] px-3 py-2 text-sm text-[var(--feature-error-700)]"
              >
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={!file || loading || shippingTesting || zipDownloading}
              onClick={generateImages}
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#3285A5] px-5 text-sm font-semibold text-white transition hover:bg-[#286E89] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {loading
                ? "Generating your product images..."
                : images.length >= variationCount
                  ? "Generate Again"
                  : images.length > 0
                    ? `Continue generation (${images.length}/${variationCount})`
                    : `✦ Generate ${variationCount} product variations`}
            </button>

            <p className="mt-3 text-center text-[11px] leading-5 text-[color:var(--feature-text-89949d)]">
              Generated images must accurately represent the product you will ship.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] p-5 shadow-sm sm:p-7">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[color:var(--feature-text-3285a5)]">
                  STEP 02
                </div>
                <h3 className="mt-1 text-xl font-semibold text-[color:var(--feature-text-20242a)]">
                  Generated image variations
                </h3>
                <p className="mt-1 text-sm text-[color:var(--feature-text-68737d)]">
                  Compare and download each product composition.
                </p>
              </div>

              <span className="rounded-lg bg-[var(--feature-bg-f6f8f9)] px-3 py-2 text-xs text-[color:var(--feature-text-68737d)]">
                {images.length}/{variationCount} generated
              </span>
            </div>

            {images.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f8fafb)] p-2">

                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[color:var(--feature-text-20242a)]">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAllImages}
                    className="h-3.5 w-3.5 accent-[#3285A5]"
                  />
                  Select all
                  <span className="text-[color:var(--feature-text-89949d)]">
                    ({selectedImages.length}/{images.length})
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => downloadImagesZip(true)}
                    style={{
                      fontSize: "11px",
                      fontWeight: 500,
                      lineHeight: "14px",
                      height: "26px",
                      minHeight: "26px",
                      padding: "5px 9px",
                      borderRadius: "6px",
                      whiteSpace: "nowrap"
                    }}
                    disabled={!selectedImages.length || zipDownloading || loading}
                    className="rounded-lg border border-[#3285A5] bg-[var(--feature-bg-ffffff)] px-2 py-1.5 text-[10px] font-medium text-[color:var(--feature-text-3285a5)] transition hover:bg-[var(--feature-bg-f0f6f8)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Download Selected
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadImagesZip(false)}
                    style={{
                      fontSize: "11px",
                      fontWeight: 500,
                      lineHeight: "14px",
                      height: "26px",
                      minHeight: "26px",
                      padding: "5px 9px",
                      borderRadius: "6px",
                      whiteSpace: "nowrap"
                    }}
                    disabled={zipDownloading || loading}
                    className="rounded-lg bg-[#3285A5] px-2 py-1.5 text-[10px] font-medium text-white transition hover:bg-[#286D88] disabled:opacity-40"
                  >
                    {zipDownloading ? "Preparing ZIP..." : "Download All ZIP"}
                  </button>
                </div>
              </div>
            )}

            {images.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {images.map((image) => (
                  <article
                    key={image.id}
                    className={`relative overflow-hidden rounded-xl border bg-[var(--feature-bg-ffffff)] ${
                        lowestCharge !== null &&
                        shippingResults[image.id]?.status === "observed" &&
                        shippingResults[image.id]?.charge === lowestCharge
                          ? "border-[#3285A5] ring-2 ring-[#3285A5]/30"
                          : "border-[var(--feature-border-e5e9ec)]"
                      }`}
                  >
                    <label className="absolute left-2 top-2 z-10 flex cursor-pointer items-center justify-center rounded-md border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)]/95 p-1.5 shadow-sm">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(image.id)}
                        onChange={() => toggleImageSelection(image.id)}
                        aria-label={`Select variation ${image.variation}`}
                        className="h-4 w-4 accent-[#3285A5]"
                      />
                    </label>

                    <Image
                      src={image.dataUrl}
                      alt={image.title || `Generated variation ${image.variation}`}
                      width={500}
                      height={500}
                      unoptimized
                      className="aspect-square w-full bg-[var(--feature-bg-f8fafb)] object-contain"
                    />

                    <div className="space-y-2 p-3">
                      <div className="text-xs font-semibold text-[color:var(--feature-text-20242a)]">
                        {image.title || `Variation ${image.variation}`}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] text-[color:var(--feature-text-89949d)]">
                          #{image.variation}
                        </span>
                        <a
                          href={image.dataUrl}
                          download={`octewe-variation-${image.variation}.jpg`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#3285A5] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#286D88]"
                        >
                          <span aria-hidden="true">↓</span>
                          Download
                        </a>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] text-[color:var(--feature-text-89949d)]">
                          Meesho estimate
                        </span>
                        <span className="rounded-md bg-[var(--feature-bg-f6f8f9)] px-2 py-1 text-[10px] text-[color:var(--feature-text-68737d)]">
                          {shippingResults[image.id]?.status === "observed"
                              ? `₹${shippingResults[image.id].charge} (Est.)`
                              : shippingResults[image.id]?.status === "testing"
                                ? "Testing..."
                                : shippingResults[image.id]?.status === "unverified"
                                  ? "Not Verified"
                                  : "Not Tested"}
                        </span>
                      </div>
                      {shippingResults[image.id]?.status === "unverified" &&
                        shippingResults[image.id]?.error && (
                          <p className="mt-2 break-words text-[11px] text-[var(--feature-error-600)]">
                            {shippingResults[image.id].error}
                          </p>
                        )}
                    </div>
                  </article>
                ))}

                {loading &&
                  Array.from({
                    length: Math.min(4, variationCount - images.length),
                  }).map((_, index) => (
                    <div
                      key={`pending-${index}`}
                      className="aspect-square animate-pulse rounded-xl bg-[var(--feature-bg-f0f3f5)]"
                    />
                  ))}
              </div>
            ) : loading ? (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="aspect-square animate-pulse rounded-xl bg-[var(--feature-bg-f0f3f5)]"
                  />
                ))}
              </div>
            ) : (
              <div className="mt-6 flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--feature-border-dce2e6)] bg-[var(--feature-bg-fafbfc)] px-6 text-center">
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((item) => (
                    <div
                      key={item}
                      className="flex h-16 w-16 items-center justify-center rounded-lg border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] text-[color:var(--feature-text-cbd0d6)]"
                    >
                      <span className="text-xl">▧</span>
                    </div>
                  ))}
                </div>

                <h4 className="mt-5 text-sm font-semibold text-[color:var(--feature-text-20242a)]">
                  Your {variationCount} product variation{variationCount === 1 ? "" : "s"} will appear here
                </h4>

                <p className="mt-2 max-w-xs text-xs leading-5 text-[color:var(--feature-text-89949d)]">
                  Upload your product image to generate {variationCount}
                  product presentation variation{variationCount === 1 ? "" : "s"}.
                </p>
              </div>
            )}

            <div className="mt-5 rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f8fafb)] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[color:var(--feature-text-20242a)]">
                    Meesho shipping comparison
                  </div>
                  <p className="mt-1 text-xs text-[color:var(--feature-text-68737d)]">
                    Automated marketplace comparison is paused pending compliance review. Image generation and downloads remain available.
                  </p>
                </div>

                <span className="rounded-lg bg-[var(--feature-bg-ffffff)] px-2.5 py-1.5 text-[10px] font-medium text-[color:var(--feature-text-89949d)]">
                  {!MARKETPLACE_SHIPPING_TEST_ENABLED
                    ? "Paused"
                    : shippingTesting ? "Testing" : "Available"}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-[var(--feature-bg-ffffff)] p-3">
                  <div className="text-[10px] text-[color:var(--feature-text-89949d)]">
                    Lowest observed estimate
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[color:var(--feature-text-20242a)]">
                    {lowestCharge === null ? "—" : `₹${lowestCharge}`}
                  </div>
                </div>

                <div className="rounded-lg bg-[var(--feature-bg-ffffff)] p-3">
                  <div className="text-[10px] text-[color:var(--feature-text-89949d)]">
                    Highest observed estimate
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[color:var(--feature-text-20242a)]">
                    {highestCharge === null ? "—" : `₹${highestCharge}`}
                  </div>
                </div>

<button
                type="button"
                onClick={testShippingCharges}
                disabled={
                  !MARKETPLACE_SHIPPING_TEST_ENABLED ||
                  shippingTesting || loading ||
                  images.length === 0
                }
                className="col-span-2 mt-4 block w-full rounded-xl bg-[#3285A5] px-5 py-3.5 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-[#286D88] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {!MARKETPLACE_SHIPPING_TEST_ENABLED
                  ? "Shipping Comparison — Temporarily Unavailable"
                  : shippingTesting
                    ? "Testing Shipping Charges..."
                    : "Test Shipping Charges"}
              </button>

              {shippingProgress && (
                <p className="mt-2 text-xs text-[color:var(--feature-text-68737d)]">
                  {shippingProgress}
                </p>
              )}
              </div>
            </div>
          </div>
        </section>
        {historyMessage && (
          <p
            role="status"
            className="rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] px-4 py-3 text-xs text-[color:var(--feature-text-68737d)]"
          >
            {historyMessage}
          </p>
        )}
      
        <section className="rounded-2xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[color:var(--feature-text-20242a)]">
                Generation History
              </h2>
              <p className="mt-1 text-xs text-[color:var(--feature-text-68737d)]">
                Your latest 20 generations saved on this browser.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-md bg-[var(--feature-bg-f6f8f9)] px-3 py-1.5 text-xs text-[color:var(--feature-text-68737d)]">
                {history.length}/20 batches
              </span>

              <button
                type="button"
                onClick={removeAllHistory}
                disabled={
                  !history.length || historyBusy ||
                  loading || shippingTesting || zipDownloading
                }
                className="text-xs font-medium text-[var(--feature-error-600)] disabled:opacity-40"
              >
                Clear all
              </button>
            </div>
          </div>

          {historyError && (
            <p role="alert" className="mt-4 text-xs text-[var(--feature-error-600)]">
              {historyError}
            </p>
          )}

          {historyLoading ? (
            <p className="py-10 text-center text-sm text-[color:var(--feature-text-89949d)]">
              Loading your history...
            </p>
          ) : history.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[var(--feature-border-dce2e6)] bg-[var(--feature-bg-fafbfc)] p-8 text-center">
              <p className="text-sm font-medium text-[color:var(--feature-text-20242a)]">
                No saved generations yet
              </p>
              <p className="mt-2 text-xs text-[color:var(--feature-text-89949d)]">
                Your generated images will automatically appear here.
              </p>
            </div>
          ) : (
            <div className="mt-5 divide-y divide-[#E5E9EC]">
              {history.map((batch) => (
                <article
                  key={batch.id}
                  className="flex flex-wrap items-center gap-4 py-4"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f6f8f9)]">
                    {batch.images[0] && (
                      <Image
                        src={batch.images[0].dataUrl}
                        alt="Saved generation"
                        fill
                        unoptimized
                        className="object-contain"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[color:var(--feature-text-20242a)]">
                      {batch.fileName}
                    </p>
                    <p className="mt-1 text-xs text-[color:var(--feature-text-68737d)]">
                      {batch.images.length} images
                      {" · "}
                      {batch.mode === "model" ? "Model-worn" : "Product"}
                    </p>
                    <p className="mt-1 text-[11px] text-[color:var(--feature-text-89949d)]">
                      {new Date(batch.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openHistoryBatch(batch)}
                      disabled={
                        historyBusy || loading ||
                        shippingTesting || zipDownloading
                      }
                      className="rounded-lg bg-[#3285A5]/10 px-4 py-2 text-xs font-semibold text-[color:var(--feature-text-3285a5)] disabled:opacity-40"
                    >
                      Open
                    </button>

                    <button
                      type="button"
                      onClick={() => removeHistoryBatch(batch.id)}
                      disabled={
                        historyBusy || loading ||
                        shippingTesting || zipDownloading
                      }
                      className="px-2 py-2 text-xs text-[color:var(--feature-text-89949d)] hover:text-[var(--feature-error-600)] disabled:opacity-40"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <p className="mt-4 text-[11px] text-[color:var(--feature-text-89949d)]">
            History is stored locally on this browser and is not synced across devices.
          </p>
        </section>

      </main>
    </>
  );
}
