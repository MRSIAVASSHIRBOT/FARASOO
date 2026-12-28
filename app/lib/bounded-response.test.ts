import { describe, expect, it, vi } from "vitest";
import { readBoundedResponseText, ResponseBodyLimitError } from "./bounded-response";

describe("readBoundedResponseText", () => {
  it("reads valid UTF-8 when the declared size is within the limit", async () => {
    const response = new Response("فراسو", {
      headers: { "Content-Length": String(new TextEncoder().encode("فراسو").byteLength) },
    });
    await expect(readBoundedResponseText(response, 64)).resolves.toBe("فراسو");
  });

  it("rejects a declared body that exceeds the limit before reading it", async () => {
    const response = new Response("too large", {
      headers: { "Content-Length": "9" },
    });
    await expect(readBoundedResponseText(response, 8)).rejects.toBeInstanceOf(ResponseBodyLimitError);
  });

  it("cancels a chunked stream as soon as the actual byte limit is exceeded", async () => {
    const cancel = vi.fn();
    const response = new Response(new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("12345"));
        controller.enqueue(new TextEncoder().encode("67890"));
      },
      cancel,
    }));
    await expect(readBoundedResponseText(response, 8)).rejects.toBeInstanceOf(ResponseBodyLimitError);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("preserves the size-limit error if stream cancellation itself fails", async () => {
    const response = new Response(new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(9));
      },
      cancel() {
        throw new Error("cancel failed");
      },
    }));
    await expect(readBoundedResponseText(response, 8)).rejects.toBeInstanceOf(ResponseBodyLimitError);
  });

  it("rejects malformed content-length metadata", async () => {
    const response = new Response("ok", {
      headers: { "Content-Length": "8, 8" },
    });
    await expect(readBoundedResponseText(response, 64)).rejects.toThrow(/content length/);
  });

  it("rejects invalid UTF-8 instead of silently replacing bytes", async () => {
    const response = new Response(new Uint8Array([0xc3, 0x28]));
    await expect(readBoundedResponseText(response, 8)).rejects.toThrow(/UTF-8/);
  });

  it("rejects invalid configured limits", async () => {
    await expect(readBoundedResponseText(new Response("x"), 0)).rejects.toThrow(/positive safe/);
    await expect(readBoundedResponseText(new Response("x"), Number.POSITIVE_INFINITY)).rejects.toThrow(/positive safe/);
  });
});
