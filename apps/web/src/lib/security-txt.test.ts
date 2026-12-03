import { describe, expect, it } from "vitest";
import { securityTxt } from "./security-txt";

const now = new Date("2026-12-03T10:00:00Z");
describe("security.txt", () => {
  it("is not published without a contact", () => {
    expect(securityTxt(undefined, "https://www.example.lt", now)).toBeNull();
    expect(securityTxt("  ", "https://www.example.lt", now)).toBeNull();
  });
  it("has the fields RFC 9116 requires, and expires in under a year", () => {
    const txt = securityTxt("security@example.lt", "https://www.example.lt", now)!;
    expect(txt).toContain("Contact: mailto:security@example.lt\n");
    expect(txt).toContain("Expires: 2027-06-01T10:00:00Z\n");
    expect(txt).toContain("Canonical: https://www.example.lt/.well-known/security.txt\n");
  });
  it("accepts an https reporting page and refuses anything else", () => {
    expect(securityTxt("https://example.lt/report", "https://www.example.lt", now)).toContain(
      "Contact: https://example.lt/report",
    );
    expect(() => securityTxt("http://example.lt/report", "https://www.example.lt", now)).toThrow();
    expect(() => securityTxt("call us", "https://www.example.lt", now)).toThrow();
  });
});
