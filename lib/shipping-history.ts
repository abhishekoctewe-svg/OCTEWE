export type HistoryImage = {
  id: string;
  variation: number;
  title?: string;
  mimeType: string;
  sizeBytes?: number;
  dataUrl: string;
};

export type ShippingHistoryBatch = {
  id: string;
  createdAt: number;
  fileName: string;
  originalFile: Blob;
  originalPreview: string;
  mode: "product" | "model";
  variationCount: number;
  images: HistoryImage[];
};

const DB_PREFIX = "octewe-shipping-history-v2";

function getDatabaseName(userId: string): string {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(userId)) {
    throw new Error("An authenticated account is required.");
  }

  return `${DB_PREFIX}-${userId}`;
}
const STORE_NAME = "batches";
const DB_VERSION = 1;
const MAX_BATCHES = 20;

function openDatabase(userId: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(getDatabaseName(userId), DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {
          keyPath: "id",
        });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };

    request.onerror = () =>
      reject(request.error || new Error("History database unavailable."));

    request.onblocked = () =>
      reject(new Error("History database is blocked by another tab."));
  });
}

async function runTransaction<T>(
  userId: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDatabase(userId);

  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, mode);
      const store = transaction.objectStore(STORE_NAME);
      const request = action(store);

      transaction.oncomplete = () => resolve(request.result);

      transaction.onerror = () =>
        reject(transaction.error || request.error);

      transaction.onabort = () =>
        reject(transaction.error || new Error("History transaction aborted."));
    });
  } finally {
    db.close();
  }
}

export async function getShippingHistory(
  userId: string
): Promise<ShippingHistoryBatch[]> {
  const batches = await runTransaction(
    userId,
    "readonly",
    (store) => store.getAll()
  ) as ShippingHistoryBatch[];

  return batches.sort(
    (a, b) => b.createdAt - a.createdAt
  );
}

export type ShippingHistorySummary = {
  batchCount: number;
  imageCount: number;
  latest: { id: string; createdAt: number; fileName: string; imageCount: number }[];
};

export async function getShippingHistorySummary(userId: string): Promise<ShippingHistorySummary> {
  const db = await openDatabase(userId);
  try {
    return await new Promise<ShippingHistorySummary>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).openCursor();
      const entries: ShippingHistorySummary["latest"] = [];
      let imageCount = 0;

      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        const batch = cursor.value as ShippingHistoryBatch | null;
        if (!batch || typeof batch.id !== "string" || typeof batch.fileName !== "string" ||
          !Number.isFinite(new Date(batch.createdAt).getTime()) || !Array.isArray(batch.images)) {
          transaction.abort();
          return;
        }
        const { id, createdAt, fileName, images } = batch;
        entries.push({ id, createdAt, fileName, imageCount: images.length });
        imageCount += images.length;
        cursor.continue();
      };
      transaction.oncomplete = () => resolve({
        batchCount: entries.length,
        imageCount,
        latest: entries.sort((a, b) => b.createdAt - a.createdAt).slice(0, 5),
      });
      transaction.onerror = transaction.onabort = () => reject(new Error("Shipping history unavailable."));
    });
  } finally {
    db.close();
  }
}

export async function saveShippingHistory(
  userId: string,
  batch: ShippingHistoryBatch
): Promise<void> {
  if (!batch.images.length) return;

  const db = await openDatabase(userId);

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);

      store.put(batch);

      const request = store.getAll();

      request.onsuccess = () => {
        const batches = request.result as ShippingHistoryBatch[];

        batches.sort((a, b) => b.createdAt - a.createdAt);

        for (const old of batches.slice(MAX_BATCHES)) {
          store.delete(old.id);
        }
      };

      transaction.oncomplete = () => resolve();

      transaction.onerror = () =>
        reject(transaction.error || new Error("Could not save history."));

      transaction.onabort = () =>
        reject(transaction.error || new Error("History save aborted."));
    });
  } finally {
    db.close();
  }
}

export async function deleteShippingHistory(
  userId: string,
  id: string
): Promise<void> {
  await runTransaction(
    userId,
    "readwrite",
    (store) => store.delete(id)
  );
}

export async function clearShippingHistory(
  userId: string
): Promise<void> {
  await runTransaction(
    userId,
    "readwrite",
    (store) => store.clear()
  );
}
