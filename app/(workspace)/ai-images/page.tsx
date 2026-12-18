"use client";

import Image from "next/image";
import { useRef, useState } from "react";

type ImageConcept = {
  variation: number;
  title: string;
  scene: string;
};

type GeneratedImage = {
  id: string;
  variation: number;
  title?: string;
  mimeType: string;
  sizeBytes?: number;
  dataUrl: string;
};

export default function AIImageStudioPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [concepts, setConcepts] = useState<ImageConcept[]>([]);
  const [productSummary, setProductSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [imageCount, setImageCount] = useState(20);
  const [outputFormat, setOutputFormat] = useState<"jpeg" | "png" | "webp">("jpeg");
  const inputRef = useRef<HTMLInputElement>(null);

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

    setFile(nextFile);
    setPreview(URL.createObjectURL(nextFile));
    setImages([]);
    setConcepts([]);
    setProductSummary("");
    setProgress("");
    setError("");
  }

  async function generateImages() {
    if (!file || loading || images.length >= imageCount) return;

    setLoading(true);
    setError("");

    try {
      let activeConcepts = concepts;

      if (activeConcepts.length === 0) {
        setProgress(`Analysing your product and planning ${imageCount} unique scenes...`);

        const planBody = new FormData();
        planBody.append("image", file);
        planBody.append("action", "plan");
        planBody.append("imageCount", String(imageCount));

        const planResponse = await fetch("/api/ai-images/generate", {
          method: "POST",
          body: planBody,
        });

        const planResult = await planResponse.json();

        if (!planResponse.ok || !planResult.success) {
          throw new Error(
            planResult.error || "Unable to analyse the product image."
          );
        }

        if (
          !Array.isArray(planResult.concepts) ||
          planResult.concepts.length !== imageCount
        ) {
          throw new Error(`AI did not return a complete ${imageCount}-image plan.`);
        }

        activeConcepts = planResult.concepts;
        setConcepts(activeConcepts);
        setProductSummary(planResult.productSummary || "");
      }

      const existingVariations = new Set(
        images.map((image) => image.variation)
      );

      const pendingConcepts = activeConcepts.filter(
        (concept) => !existingVariations.has(concept.variation)
      );

      for (const concept of pendingConcepts) {
        const nextNumber = existingVariations.size + 1;
        setProgress(`Generating image ${nextNumber} of ${imageCount}...`);

        const body = new FormData();
        body.append("image", file);
        body.append("action", "generate");
        body.append("concepts", JSON.stringify([concept]));
        body.append("outputFormat", outputFormat);

        const response = await fetch("/api/ai-images/generate", {
          method: "POST",
          body,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error || `Unable to generate image ${nextNumber}.`
          );
        }

        if (!Array.isArray(result.images) || result.images.length !== 1) {
          throw new Error(`Image ${nextNumber} did not return exactly one result.`);
        }

        const successfulImages: GeneratedImage[] = result.images;
        setImages((previous) => [...previous, ...successfulImages]);

        successfulImages.forEach((image) => {
          existingVariations.add(image.variation);
        });

        setProgress(`Generated ${existingVariations.size} of ${imageCount} images.`);
      }

      if (existingVariations.size === imageCount) {
        setProgress(`All ${imageCount} product images generated successfully.`);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
      setProgress(
        "Completed images are preserved. You can retry the remaining images."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <main className="mx-auto w-full max-w-[1500px] space-y-7 px-4 py-7 sm:px-6 lg:px-8">
        <section className="relative isolate min-h-[220px] overflow-hidden rounded-3xl border border-[var(--feature-border-cbd0d6)] bg-gradient-to-r from-[var(--feature-from-e5ecef)] via-[var(--feature-via-dce8ec)] to-[var(--feature-to-c8dde4)] px-6 py-7 shadow-[0_12px_32px_rgba(32,36,42,0.07)] sm:px-9 sm:py-8">
          <div className="pointer-events-none absolute inset-y-0 right-0 w-[55%] bg-gradient-to-l from-[#3285A5]/15 to-transparent" />
          <div className="relative grid min-h-[164px] items-center gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="max-w-2xl">
              <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[1.6px] text-[color:var(--feature-text-286e89)]">
                <span className="h-2 w-2 rounded-full bg-[#3285A5]" />
                AI IMAGE STUDIO
              </div>
              <h3 className="text-3xl font-extrabold leading-[1.08] tracking-tight text-[color:var(--feature-text-20242a)] sm:text-4xl lg:text-[42px]">
                Create stunning
                <span className="block text-[color:var(--feature-text-286e89)]">product images.</span>
              </h3>
              <p className="mt-2 text-sm font-medium text-[color:var(--feature-text-53616b)] sm:text-base">
                Generate {imageCount} unique, high-quality product compositions with AI.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-[var(--feature-bg-ffffff)]/90 px-3.5 py-2 text-xs font-bold text-[color:var(--feature-text-20242a)]"><span className="text-[color:var(--feature-text-3285a5)]">▧</span> {imageCount} Variations</span>
                <span className="inline-flex items-center gap-2 rounded-full bg-[var(--feature-bg-ffffff)]/90 px-3.5 py-2 text-xs font-bold text-[color:var(--feature-text-20242a)]"><span className="text-[color:var(--feature-text-3285a5)]">✦</span> AI-Powered</span>
                <span className="inline-flex items-center gap-2 rounded-full bg-[var(--feature-bg-ffffff)]/90 px-3.5 py-2 text-xs font-bold text-[color:var(--feature-text-20242a)]"><span className="text-[color:var(--feature-text-3285a5)]">◇</span> High Quality</span>
              </div>
            </div>
            <div aria-hidden="true" className="relative mx-auto hidden h-[164px] w-full max-w-[390px] items-end justify-center lg:flex">
              <div className="absolute bottom-2 h-24 w-64 rounded-full bg-[#3285A5]/20 blur-2xl" />
              <div className="absolute bottom-4 h-12 w-64 rounded-xl border border-white/80 bg-gradient-to-b from-[var(--feature-from-ffffff)] to-[var(--feature-to-aebfc6)] shadow-[0_18px_28px_rgba(32,36,42,0.16)]" />
              <div className="absolute bottom-16 h-20 w-40 rounded-t-[80px] border border-white/80 bg-gradient-to-b from-[var(--feature-from-ffffff)]/90 to-[var(--feature-to-afc5ce)] shadow-[0_10px_25px_rgba(32,36,42,0.12)]" />
              <div className="absolute bottom-[76px] h-12 w-28 -rotate-6 rounded-[28px_38px_18px_18px] border border-white/50 bg-gradient-to-br from-[#3285A5] via-[#286E89] to-[#20242A] shadow-[0_12px_20px_rgba(32,36,42,0.22)]" />
              <div className="absolute bottom-[73px] h-2 w-24 -rotate-6 rounded-full bg-[var(--feature-bg-cbd0d6)]" />
              <span className="absolute right-[12%] top-4 text-3xl text-[color:var(--feature-text-3285a5)]">✦</span>
              <span className="absolute left-[12%] top-8 text-xl text-[color:var(--feature-text-3285a5)]/70">✧</span>
            </div>
          </div>
        </section>

        <section className="grid items-start gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className="rounded-3xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] p-5 shadow-[0_12px_40px_rgba(32,36,42,0.045)] sm:p-7">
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

              
            </div>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-6 flex min-h-[270px] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[var(--feature-border-bfcbd1)] bg-[var(--feature-bg-f8fafb)] p-5 text-center transition duration-200 hover:border-[#3285A5] hover:bg-[var(--feature-bg-f0f6f8)]"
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
                  <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#3285A5]/10 bg-[var(--feature-bg-eaf3f6)] text-3xl text-[color:var(--feature-text-3285a5)]">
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
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(event) => selectFile(event.target.files?.[0])}
            />

            {file && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f6f8f9)] px-3.5 py-3 text-xs text-[color:var(--feature-text-53616b)]">
                <span className="min-w-0 truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setPreview("");
                    setImages([]);
                    setConcepts([]);
                    setProductSummary("");
                    setProgress("");
                    setError("");
                    if (inputRef.current) inputRef.current.value = "";
                  }}
                  className="shrink-0 text-[color:var(--feature-text-3285a5)] hover:underline"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="mt-5 rounded-2xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] p-4 sm:p-5">
              <div className="text-sm font-semibold text-[color:var(--feature-text-20242a)]">
                Generation settings
              </div>
              <label className="mt-4 block text-sm">
                <span className="mb-2 block text-[color:var(--feature-text-68737d)]">Number of images</span>
                <select
                  value={imageCount}
                  disabled={loading || images.length > 0 || concepts.length > 0}
                  onChange={(event) => {
                    setImageCount(Number(event.target.value));
                    setConcepts([]);
                    setProductSummary("");
                    setProgress("");
                    setError("");
                  }}
                  className="h-11 w-full rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] px-3 text-sm font-medium text-[color:var(--feature-text-20242a)] outline-none focus:border-[#3285A5] disabled:cursor-not-allowed disabled:bg-[var(--feature-bg-f6f8f9)] disabled:opacity-70"
                >
                  {Array.from({ length: 20 }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? "image" : "images"}
                    </option>
                  ))}
                </select>
              </label>

              <label className="mt-4 block text-sm">
                <span className="mb-2 block text-[color:var(--feature-text-68737d)]">Output format</span>
                <select
                  value={outputFormat}
                  disabled={loading || images.length > 0 || concepts.length > 0}
                  onChange={(event) => {
                    setOutputFormat(event.target.value as "jpeg" | "png" | "webp");
                    setConcepts([]);
                    setProductSummary("");
                    setProgress("");
                    setError("");
                  }}
                  className="h-11 w-full rounded-xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] px-3 text-sm font-medium text-[color:var(--feature-text-20242a)] outline-none focus:border-[#3285A5] disabled:cursor-not-allowed disabled:bg-[var(--feature-bg-f6f8f9)] disabled:opacity-70"
                >
                  <option value="jpeg">JPG</option>
                  <option value="png">PNG</option>
                  <option value="webp">WebP</option>
                </select>
              </label>

              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-[color:var(--feature-text-68737d)]">Scene planning</span>
                <span className="font-medium text-[color:var(--feature-text-286e89)]">Product-specific AI</span>
              </div></div>

            {productSummary && (
              <div className="mt-4 rounded-2xl border border-[var(--feature-border-dce5e9)] bg-[var(--feature-bg-f0f6f8)] p-4">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[color:var(--feature-text-286e89)]">
                  AI product analysis
                </div>
                <p className="mt-1 text-sm leading-5 text-[color:var(--feature-text-20242a)]">
                  {productSummary}
                </p>
              </div>
            )}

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
              disabled={!file || loading || images.length >= imageCount}
              onClick={generateImages}
              className="mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#3285A5] px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(50,133,165,0.2)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#286E89] hover:shadow-[0_12px_24px_rgba(50,133,165,0.25)] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
            >
              {loading
                ? "Generating your product images..."
                : images.length >= imageCount
                  ? `All ${imageCount} images generated`
                  : images.length > 0
                    ? `Continue generation (${images.length}/${imageCount})`
                    : `✦ Generate ${imageCount} product images`}
            </button>

            <p className="mt-3 text-center text-[11px] leading-5 text-[color:var(--feature-text-89949d)]">
              Generated images must accurately represent the product you will ship.
            </p>
          </div>

          <div className="rounded-3xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] p-5 shadow-[0_12px_40px_rgba(32,36,42,0.06)] sm:p-7">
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

              <span className="rounded-full border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-f6f8f9)] px-4 py-2 text-xs font-medium tabular-nums text-[color:var(--feature-text-68737d)]">
                {images.length}/{imageCount} generated
              </span>
            </div>

            {images.length > 0 ? (
              <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
                {images.map((image) => (
                  <article
                    key={image.id}
                    className="group overflow-hidden rounded-2xl border border-[var(--feature-border-e5e9ec)] bg-[var(--feature-bg-ffffff)] shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <Image
                      src={image.dataUrl}
                      alt={image.title || `Generated variation ${image.variation}`}
                      width={500}
                      height={500}
                      unoptimized
                      className="aspect-square w-full bg-[var(--feature-bg-f6f8f9)] object-contain transition duration-300 group-hover:scale-[1.02]"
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
                          download={`octewe-variation-${image.variation}.${outputFormat === "jpeg" ? "jpg" : outputFormat}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#3285A5] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#286D88]"
                        >
                          <span aria-hidden="true">↓</span>
                          Download
                        </a>
                      </div>
                    </div>
                  </article>
                ))}

                {loading &&
                  Array.from({
                    length: Math.min(4, imageCount - images.length),
                  }).map((_, index) => (
                    <div
                      key={`pending-${index}`}
                      className="aspect-square animate-pulse rounded-xl bg-[var(--feature-bg-f0f3f5)]"
                    />
                  ))}
              </div>
            ) : loading ? (
              <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="aspect-square animate-pulse rounded-xl bg-[var(--feature-bg-f0f3f5)]"
                  />
                ))}
              </div>
            ) : (
              <div className="mt-6 flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--feature-border-dce2e6)] bg-[var(--feature-bg-f6f8f9)] px-6 text-center">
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
                  Your {imageCount} product-specific images will appear here
                </h4>

                <p className="mt-2 max-w-xs text-xs leading-5 text-[color:var(--feature-text-89949d)]">
                  Upload your product image to analyse it and generate {imageCount}
                  unique photography scenes.
                </p>
              </div>
            )}

            
          </div>
        </section>
      </main>
    </>
  );
}
