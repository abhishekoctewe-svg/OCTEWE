type HistoryImageMetadata = {
  id: string;
  variation: number;
  title?: string;
  mimeType: string;
  sizeBytes?: number;
};

export type HistoryImage = HistoryImageMetadata & (
  | { blob: Blob; thumbnail?: Blob; dataUrl?: never }
  | { dataUrl: string; blob?: never; thumbnail?: never }
);

export type ShippingHistoryBatch = {
  id: string;
  createdAt: number;
  fileName: string;
  originalFile: Blob;
  mode: "product" | "model";
  variationCount: number;
  cutout?: Blob;
  treatment?: "cutout" | "original";
  images: HistoryImage[];
};

export const MAX_HISTORY_BATCHES = 20;
export const MAX_HISTORY_BYTES = 80 * 1024 * 1024;

const DB_PREFIX = "octewe-shipping-history-v2";
const STORE_NAME = "batches";

function openDatabase(userId: string): Promise<IDBDatabase> {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(userId)) {
    return Promise.reject(new Error("An authenticated account is required."));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(`${DB_PREFIX}-${userId}`, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error ?? new Error("History database unavailable."));
    request.onblocked = () => reject(new Error("Local history is blocked by another tab."));
  });
}

async function withHistory<T>(
  userId: string, mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => () => T,
): Promise<T> {
  const db = await openDatabase(userId);
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      const result = action(tx.objectStore(STORE_NAME));
      tx.oncomplete = () => resolve(result());
      tx.onabort = () => reject(tx.error ?? new Error("Local history operation could not finish."));
    });
  } finally {
    db.close();
  }
}

function withCursor(store: IDBObjectStore, visit: (batch: ShippingHistoryBatch) => void, done?: () => void) {
  const request = store.openCursor();
  request.onsuccess = () => {
    const cursor = request.result;
    if (cursor) {
      visit(cursor.value);
      cursor.continue();
    } else {
      done?.();
    }
  };
}

export type ShippingHistoryEntry = {
  id: string;
  createdAt: number;
  fileName: string;
  mode: ShippingHistoryBatch["mode"];
  imageCount: number;
  variationCount: number;
};

export async function listShippingHistory(userId: string): Promise<ShippingHistoryEntry[]> {
  return withHistory(userId, "readonly", (store) => {
    const entries: ShippingHistoryEntry[] = [];
    withCursor(store, (batch) => {
      const { id, createdAt, fileName, mode, variationCount, images } = batch;
      if (typeof id === "string" && typeof fileName === "string" &&
          Number.isFinite(new Date(createdAt).getTime()) && Array.isArray(images)) {
        entries.push({ id, createdAt, fileName, mode, variationCount, imageCount: images.length });
      }
    });
    return () => entries.sort((a, b) => b.createdAt - a.createdAt);
  });
}

export async function getShippingHistoryBatch(userId: string, id: string) {
  return withHistory(userId, "readonly", (store) => {
    const request: IDBRequest<ShippingHistoryBatch | undefined> = store.get(id);
    return () => request.result;
  });
}

export type ShippingHistorySummary = {
  batchCount: number;
  imageCount: number;
  latest: { id: string; createdAt: number; fileName: string; imageCount: number }[];
};

export async function getShippingHistorySummary(userId: string): Promise<ShippingHistorySummary> {
  const entries = await listShippingHistory(userId);
  return {
    batchCount: entries.length,
    imageCount: entries.reduce((sum, batch) => sum + batch.imageCount, 0),
    latest: entries.slice(0, 5).map(({ id, createdAt, fileName, imageCount }) => ({ id, createdAt, fileName, imageCount })),
  };
}

function batchBytes(batch: ShippingHistoryBatch) {
  return (batch.originalFile?.size ?? 0) + (batch.cutout?.size ?? 0) + 1024 +
    (batch.images ?? []).reduce((total, image) => total +
      (image.blob ? image.blob.size + (image.thumbnail?.size ?? 0) : 2 * (image.dataUrl?.length ?? 0)), 0);
}

export async function saveShippingHistory(userId: string, batch: ShippingHistoryBatch): Promise<void> {
  if (!batch.images.length) return;
  const currentBytes = batchBytes(batch);
  if (currentBytes > MAX_HISTORY_BYTES) throw new Error("This batch is too large for local history.");
  await withHistory(userId, "readwrite", (store) => {
    const existing: { id: string; createdAt: number; bytes: number }[] = [];
    withCursor(store, (entry) => {
      if (entry.id !== batch.id) existing.push({ id: entry.id, createdAt: entry.createdAt, bytes: batchBytes(entry) });
    }, () => {
      existing.sort((a, b) => b.createdAt - a.createdAt);
      let bytes = currentBytes;
      let count = 1;
      for (const entry of existing) {
        if (count >= MAX_HISTORY_BATCHES || bytes + entry.bytes > MAX_HISTORY_BYTES) {
          store.delete(entry.id);
        } else {
          bytes += entry.bytes;
          count++;
        }
      }
      store.put(batch);
    });
    return () => undefined;
  });
}

export async function deleteShippingHistory(userId: string, id: string): Promise<void> {
  await withHistory(userId, "readwrite", (store) => {
    store.delete(id);
    return () => undefined;
  });
}

export async function clearShippingHistory(userId: string): Promise<void> {
  await withHistory(userId, "readwrite", (store) => {
    store.clear();
    return () => undefined;
  });
}
