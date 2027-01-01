export class ResponseBodyLimitError extends RangeError {
  constructor() {
    super("The upstream response exceeds the configured byte limit.");
    this.name = "ResponseBodyLimitError";
  }
}

/**
 * Read an upstream response as UTF-8 while enforcing a hard byte limit during
 * streaming. Checking only after response.text() would buffer an unbounded body.
 */
export async function readBoundedResponseText(
  response: Response,
  maxBytes: number,
): Promise<string> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError("A positive safe response byte limit is required.");
  }

  const declaredLength = response.headers.get("content-length");
  if (declaredLength !== null) {
    if (!/^\d+$/.test(declaredLength)) {
      throw new TypeError("The upstream response has an invalid content length.");
    }
    if (Number(declaredLength) > maxBytes) {
      throw new ResponseBodyLimitError();
    }
  }

  if (!response.body) return "";

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        const limitError = new ResponseBodyLimitError();
        try {
          await reader.cancel();
        } catch {
          // A failed cancellation must not mask the byte-limit violation.
        }
        throw limitError;
      }
      chunks.push(value);
    }
  } catch (error) {
    try {
      await reader.cancel();
    } catch {
      // Preserve the original read/limit error.
    }
    throw error;
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new TypeError("The upstream response is not valid UTF-8.");
  }
}
