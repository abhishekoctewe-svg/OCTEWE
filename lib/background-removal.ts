type ModelMessage = { stage: string } | { image: Blob } | { error: string };

export async function removeImageBackground(
  source: Blob, signal: AbortSignal, onProgress: (message: string) => void,
): Promise<Blob> {
  signal.throwIfAborted();
  if (!("gpu" in navigator) || !navigator.gpu || typeof OffscreenCanvas === "undefined") {
    throw new Error("WebGPU background removal is unavailable in this browser.");
  }

  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./background-removal.worker.ts", import.meta.url), { type: "module" });
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("Background removal took too long."));
    }, 60_000);

    function cleanup() {
      signal.removeEventListener("abort", abort);
      window.clearTimeout(timeout);
      worker.terminate();
    }

    function abort() {
      cleanup();
      reject(signal.reason);
    }

    signal.addEventListener("abort", abort, { once: true });
    worker.onmessage = ({ data }: MessageEvent<ModelMessage>) => {
      if ("stage" in data) {
        onProgress(data.stage);
        return;
      }
      cleanup();
      if ("image" in data) resolve(data.image);
      else reject(new Error(data.error));
    };
    worker.onerror = () => {
      cleanup();
      reject(new Error("The background-removal worker could not start."));
    };
    worker.postMessage(source);
  });
}
