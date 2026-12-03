import { describe, expect, it } from "vitest";
import { generateKeys, open, parsePrivateKey, parsePublicKey, seal } from "./seal.js";

describe("sealed boxes", () => {
  const keys = generateKeys();
  const pub = parsePublicKey(keys.publicKey);
  const priv = parsePrivateKey(keys.privateKey);

  it("round-trips text, including Lithuanian letters", () => {
    expect(open(priv, seal(pub, "Ąžuolas Žemaitis"))).toBe("Ąžuolas Žemaitis");
  });
  it("produces different ciphertext every time", () => {
    expect(seal(pub, "a").equals(seal(pub, "a"))).toBe(false);
  });
  it("cannot be opened with another key", () => {
    const other = parsePrivateKey(generateKeys().privateKey);
    expect(() => open(other, seal(pub, "secret"))).toThrow();
  });
  it("detects tampering", () => {
    const box = seal(pub, "secret");
    box[box.length - 1]! ^= 1;
    expect(() => open(priv, box)).toThrow();
  });
  it("rejects malformed public keys", () => {
    expect(() => parsePublicKey("abc")).toThrow(/32 bytes/);
  });
});
