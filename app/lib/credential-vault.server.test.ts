import { describe, expect, it } from "vitest";
import {
  decryptProviderCredential,
  encryptProviderCredential,
  type CredentialContext,
} from "./credential-vault.server";

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

const masterKey = base64Url(Uint8Array.from({ length: 32 }, (_, index) => index + 1));
const context: CredentialContext = {
  ownerUserId: "user_01",
  connectionId: "conn_01",
  providerKey: "provider_demo",
};

describe("provider credential envelope encryption", () => {
  it("encrypts and decrypts with the same owner and connection context", async () => {
    const envelope = await encryptProviderCredential("test-secret-value", context, masterKey, "vault-key-2026-01");
    expect(envelope.version).toBe(1);
    expect(envelope.ciphertext).not.toContain("test-secret-value");
    await expect(
      decryptProviderCredential(envelope, context, masterKey, "vault-key-2026-01"),
    ).resolves.toBe("test-secret-value");
  });

  it("uses fresh nonces and wrapped data keys for each encryption", async () => {
    const first = await encryptProviderCredential("same-secret", context, masterKey, "vault-key-2026-01");
    const second = await encryptProviderCredential("same-secret", context, masterKey, "vault-key-2026-01");
    expect(first.nonce).not.toBe(second.nonce);
    expect(first.wrapNonce).not.toBe(second.wrapNonce);
    expect(first.ciphertext).not.toBe(second.ciphertext);
    expect(first.wrappedDek).not.toBe(second.wrappedDek);
  });

  it("rejects a different owner, connection or provider context", async () => {
    const envelope = await encryptProviderCredential("test-secret-value", context, masterKey, "vault-key-2026-01");
    await expect(
      decryptProviderCredential(envelope, { ...context, ownerUserId: "user_02" }, masterKey, "vault-key-2026-01"),
    ).rejects.toThrow("Credential decryption failed");
    await expect(
      decryptProviderCredential(envelope, { ...context, connectionId: "conn_02" }, masterKey, "vault-key-2026-01"),
    ).rejects.toThrow("Credential decryption failed");
    await expect(
      decryptProviderCredential(envelope, { ...context, providerKey: "another_provider" }, masterKey, "vault-key-2026-01"),
    ).rejects.toThrow("Credential decryption failed");
  });

  it("rejects a wrong master key and key identifier", async () => {
    const envelope = await encryptProviderCredential("test-secret-value", context, masterKey, "vault-key-2026-01");
    const wrongKey = base64Url(Uint8Array.from({ length: 32 }, (_, index) => 255 - index));
    await expect(
      decryptProviderCredential(envelope, context, wrongKey, "vault-key-2026-01"),
    ).rejects.toThrow("Credential decryption failed");
    await expect(
      decryptProviderCredential(envelope, context, masterKey, "vault-key-2026-02"),
    ).rejects.toThrow("Credential decryption failed");
  });

  it("rejects tampered ciphertext", async () => {
    const envelope = await encryptProviderCredential("test-secret-value", context, masterKey, "vault-key-2026-01");
    const replacement = envelope.ciphertext[0] === "A" ? "B" : "A";
    const tampered = { ...envelope, ciphertext: replacement + envelope.ciphertext.slice(1) };
    await expect(
      decryptProviderCredential(tampered, context, masterKey, "vault-key-2026-01"),
    ).rejects.toThrow("Credential decryption failed");
  });

  it("rejects malformed keys and oversized credentials", async () => {
    await expect(
      encryptProviderCredential("secret", context, "not-a-valid-key", "vault-key-2026-01"),
    ).rejects.toThrow();
    await expect(
      encryptProviderCredential("x".repeat(8193), context, masterKey, "vault-key-2026-01"),
    ).rejects.toThrow("8192-byte limit");
  });
});
