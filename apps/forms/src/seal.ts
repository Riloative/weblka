import {
  createCipheriv,
  createDecipheriv,
  createPrivateKey,
  createPublicKey,
  diffieHellman,
  generateKeyPairSync,
  hkdfSync,
  randomBytes,
  type KeyObject,
} from "node:crypto";

/**
 * Sealed boxes for registration data.
 *
 * The forms API holds only the PUBLIC key. It can encrypt a new registration but cannot read any stored one, so a
 * compromise of the public-facing service does not expose the registrations already collected. The private key
 * stays with the people who process registrations (see docs/forms.md).
 *
 * Format (version 1): 0x01 | ephemeral X25519 public key (32) | IV (12) | GCM tag (16) | ciphertext.
 * Key: HKDF-SHA256(ECDH(ephemeral, recipient), salt = ephemeral public || recipient public, info = INFO).
 */
const VERSION = 1;
const INFO = Buffer.from("weblka-forms-seal-v1");

const rawPublic = (key: KeyObject): Buffer => {
  const x = key.export({ format: "jwk" }).x;
  if (!x) throw new Error("not an X25519 key");
  return Buffer.from(x, "base64url");
};
const publicFromRaw = (raw: Buffer): KeyObject =>
  createPublicKey({ key: { kty: "OKP", crv: "X25519", x: raw.toString("base64url") }, format: "jwk" });

/** Parses a public key given as 32 raw bytes in base64url (the `publicKey` printed by `pnpm keygen`). */
export function parsePublicKey(text: string): KeyObject {
  const raw = Buffer.from(text.trim(), "base64url");
  if (raw.length !== 32) throw new Error("registration public key must be 32 bytes, base64url-encoded");
  return publicFromRaw(raw);
}

/** Parses a private key given as a JWK JSON string (the `privateKey` printed by `pnpm keygen`). */
export function parsePrivateKey(jwkJson: string): KeyObject {
  return createPrivateKey({ key: JSON.parse(jwkJson) as Record<string, string>, format: "jwk" });
}

export function generateKeys(): { publicKey: string; privateKey: string } {
  const { publicKey, privateKey } = generateKeyPairSync("x25519");
  return {
    publicKey: rawPublic(publicKey).toString("base64url"),
    privateKey: JSON.stringify(privateKey.export({ format: "jwk" })),
  };
}

function deriveKey(shared: Buffer, ephemeralPublic: Buffer, recipientPublic: Buffer): Buffer {
  return Buffer.from(hkdfSync("sha256", shared, Buffer.concat([ephemeralPublic, recipientPublic]), INFO, 32));
}

export function seal(recipient: KeyObject, plaintext: string): Buffer {
  const ephemeral = generateKeyPairSync("x25519");
  const ephemeralPublic = rawPublic(ephemeral.publicKey);
  const shared = diffieHellman({ privateKey: ephemeral.privateKey, publicKey: recipient });
  const key = deriveKey(shared, ephemeralPublic, rawPublic(recipient));
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return Buffer.concat([Buffer.from([VERSION]), ephemeralPublic, iv, cipher.getAuthTag(), body]);
}

export function open(recipientPrivate: KeyObject, sealed: Buffer): string {
  if (sealed[0] !== VERSION || sealed.length < 1 + 32 + 12 + 16) throw new Error("unknown sealed format");
  const ephemeralPublic = sealed.subarray(1, 33);
  const iv = sealed.subarray(33, 45);
  const tag = sealed.subarray(45, 61);
  const body = sealed.subarray(61);
  const shared = diffieHellman({ privateKey: recipientPrivate, publicKey: publicFromRaw(ephemeralPublic) });
  const key = deriveKey(shared, ephemeralPublic, rawPublic(createPublicKey(recipientPrivate)));
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
}
