export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export async function readLimitedBody(
  request: Request,
  maxBytes: number
): Promise<Uint8Array> {
  const contentLength =
    request.headers.get("content-length");

  if (contentLength !== null) {
    const declaredSize = Number(contentLength);

    if (
      !Number.isSafeInteger(declaredSize) ||
      declaredSize < 0
    ) {
      throw new ApiRequestError(
        "Invalid request size.",
        400
      );
    }

    if (declaredSize > maxBytes) {
      throw new ApiRequestError(
        "Request is too large.",
        413
      );
    }
  }

  if (!request.body) {
    throw new ApiRequestError(
      "Request body is required.",
      400
    );
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      total += value.byteLength;

      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new ApiRequestError(
          "Request is too large.",
          413
        );
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const result = new Uint8Array(total);
  let offset = 0;

  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return result;
}

export async function readLimitedJson(
  request: Request,
  maxBytes: number
): Promise<unknown> {
  const contentType = (
    request.headers.get("content-type") || ""
  ).split(";")[0].trim().toLowerCase();

  if (contentType !== "application/json") {
    throw new ApiRequestError(
      "JSON request required.",
      415
    );
  }

  const bytes = await readLimitedBody(
    request,
    maxBytes
  );

  try {
    return JSON.parse(
      new TextDecoder("utf-8", {
        fatal: true
      }).decode(bytes)
    );
  } catch {
    throw new ApiRequestError(
      "Invalid JSON request.",
      400
    );
  }
}
