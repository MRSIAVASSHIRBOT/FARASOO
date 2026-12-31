/**
 * Server-only envelope encryption primitives for provider credentials.
 *
 * This module is intentionally not wired to a route yet. Callers must first
 * authenticate the user and derive ownerUserId from a verified server session.
 * The master key must be a random 32-byte base64url Worker secret; never use a
 * password, API key, or client-provided value as the master key.
 */

export type CredentialEnvelopeV1 = {
  version: 1;
  keyId: string;
  ciphertext: string;
  nonce: string;
  wrappedDek: string;
  wrapNonce: string;
};

export type CredentialContext = {
  ownerUserId: string;
  connectionId: string;
  providerKey: string;
};

const encoder = new TextEncoder();
const MAX_CREDENTIAL_BYTES = 8_192;
const MASTER_KEY_BYTES = 32;
const GCM_NONCE_BYTES = 12;
const GCM_TAG_BYTES = 16;

function assertContext(context: CredentialContext): void {
  if (
    !context ||
    typeof context.ownerUserId !== "string" ||
    context.ownerUserId.length < 1 ||
    context.ownerUserId.length > 128 ||
    typeof context.connectionId !== "string" ||
    !/^[A-Za-z0-9_-]{1,128}$/.test(context.connectionId) ||
    typeof context.providerKey !== "string" ||
    !/^[a-z][a-z0-9_-]{0,63}$/.test(context.providerKey)
  ) {
    throw new TypeError("Invalid credential context");
  }
}

function assertKeyId(keyId: string): void {
  if (typeof keyId !== "string" || !/^[A-Za-z0-9._-]{1,64}$/.test(keyId)) {
    throw new TypeError("Invalid encryption key identifier");
  }
}

type Bytes = Uint8Array<ArrayBuffer>;

function decodeBase64Url(value: string, maxBytes: number): Bytes {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > Math.ceil((maxBytes * 4) / 3) + 4 ||
    !/^[A-Za-z0-9_-]+$/.test(value)
  ) {
    throw new TypeError("Invalid encoded key material");
  }

  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new TypeError("Invalid encoded key material");
  }
  if (binary.length > maxBytes) throw new RangeError("Encoded key material is too large");
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function associatedData(context: CredentialContext, purpose: "credential" | "dek"): Bytes {
  return encoder.encode(JSON.stringify([
    "farasoo-provider-credential",
    1,
    context.ownerUserId,
    context.connectionId,
    context.providerKey,
    purpose,
  ]));
}

async function importAesKey(raw: Bytes, usages: KeyUsage[]): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, usages);
}

async function importMasterKey(masterKeyBase64Url: string): Promise<CryptoKey> {
  const raw = decodeBase64Url(masterKeyBase64Url, MASTER_KEY_BYTES);
  if (raw.byteLength !== MASTER_KEY_BYTES) {
    throw new RangeError("The credential vault master key must be exactly 32 bytes");
  }
  try {
    return await importAesKey(raw, ["encrypt", "decrypt"]);
  } finally {
    raw.fill(0);
  }
}

function randomBytes(length: number): Bytes {
  return crypto.getRandomValues(new Uint8Array(length));
}

/**
 * Encrypts one provider credential with a fresh data-encryption key (DEK).
 * The DEK is separately wrapped by the Worker-held master key.
 */
export async function encryptProviderCredential(
  plaintext: string,
  context: CredentialContext,
  masterKeyBase64Url: string,
  keyId: string,
): Promise<CredentialEnvelopeV1> {
  assertContext(context);
  assertKeyId(keyId);
  if (typeof plaintext !== "string" || plaintext.length === 0) {
    throw new TypeError("Credential must be a non-empty string");
  }

  const plaintextBytes = encoder.encode(plaintext);
  if (plaintextBytes.byteLength > MAX_CREDENTIAL_BYTES) {
    throw new RangeError("Credential exceeds the 8192-byte limit");
  }

  const masterKey = await importMasterKey(masterKeyBase64Url);
  const rawDek = randomBytes(32);
  const dek = await importAesKey(rawDek, ["encrypt", "decrypt"]);
  const nonce = randomBytes(GCM_NONCE_BYTES);
  const wrapNonce = randomBytes(GCM_NONCE_BYTES);

  let ciphertext: ArrayBuffer;
  let wrappedDek: ArrayBuffer;
  try {
    [ciphertext, wrappedDek] = await Promise.all([
      crypto.subtle.encrypt(
        { name: "AES-GCM", iv: nonce, additionalData: associatedData(context, "credential"), tagLength: 128 },
        dek,
        plaintextBytes,
      ),
      crypto.subtle.encrypt(
        { name: "AES-GCM", iv: wrapNonce, additionalData: associatedData(context, "dek"), tagLength: 128 },
        masterKey,
        rawDek,
      ),
    ]);
  } finally {
    rawDek.fill(0);
    plaintextBytes.fill(0);
  }

  return {
    version: 1,
    keyId,
    ciphertext: encodeBase64Url(new Uint8Array(ciphertext)),
    nonce: encodeBase64Url(nonce),
    wrappedDek: encodeBase64Url(new Uint8Array(wrappedDek)),
    wrapNonce: encodeBase64Url(wrapNonce),
  };
}

/**
 * Decrypts only when the same owner, connection and provider context is given.
 * The returned plaintext must remain in the request scope and never be logged
 * or returned to a browser.
 */
export async function decryptProviderCredential(
  envelope: CredentialEnvelopeV1,
  context: CredentialContext,
  masterKeyBase64Url: string,
  expectedKeyId: string,
): Promise<string> {
  try {
    assertContext(context);
    assertKeyId(expectedKeyId);
    if (!envelope || envelope.version !== 1 || envelope.keyId !== expectedKeyId) {
      throw new Error("Unsupported credential envelope");
    }

    const nonce = decodeBase64Url(envelope.nonce, GCM_NONCE_BYTES);
    const wrapNonce = decodeBase64Url(envelope.wrapNonce, GCM_NONCE_BYTES);
    const wrappedDek = decodeBase64Url(envelope.wrappedDek, 64);
    const ciphertext = decodeBase64Url(envelope.ciphertext, MAX_CREDENTIAL_BYTES + GCM_TAG_BYTES);

    if (
      nonce.byteLength !== GCM_NONCE_BYTES ||
      wrapNonce.byteLength !== GCM_NONCE_BYTES ||
      wrappedDek.byteLength !== 32 + GCM_TAG_BYTES ||
      ciphertext.byteLength < 1 + GCM_TAG_BYTES ||
      ciphertext.byteLength > MAX_CREDENTIAL_BYTES + GCM_TAG_BYTES
    ) {
      throw new Error("Malformed credential envelope");
    }

    const masterKey = await importMasterKey(masterKeyBase64Url);
    const rawDek = new Uint8Array(await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: wrapNonce, additionalData: associatedData(context, "dek"), tagLength: 128 },
      masterKey,
      wrappedDek,
    ));
    if (rawDek.byteLength !== 32) throw new Error("Invalid wrapped data key");

    let dek: CryptoKey;
    try {
      dek = await importAesKey(rawDek, ["decrypt"]);
    } finally {
      rawDek.fill(0);
    }
    const plaintext = new Uint8Array(await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: nonce, additionalData: associatedData(context, "credential"), tagLength: 128 },
      dek,
      ciphertext,
    ));
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(plaintext);
    } finally {
      plaintext.fill(0);
    }
  } catch {
    // Avoid leaking whether the owner, key, nonce, ciphertext or context failed.
    throw new Error("Credential decryption failed");
  }
}
