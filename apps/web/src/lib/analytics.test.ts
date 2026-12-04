import { describe, expect, it } from "vitest";
import { optedOut, pageView, statsSiteId } from "./analytics";

const ID = "3730d6e9-5132-4884-88e3-d142390923a9";
const page = { hostname: "www.example.lt", pathname: "/paieska/", title: "Paieška", referrer: "" };
const device = { language: "lt", width: 390, height: 844 };

describe("statistics", () => {
  it("accepts only a well-formed site identifier", () => {
    expect(statsSiteId(ID)).toBe(ID);
    expect(statsSiteId(` ${ID.toUpperCase()} `)).toBe(ID);
    expect(statsSiteId(undefined)).toBeNull();
    expect(statsSiteId("")).toBeNull();
    expect(statsSiteId('"><script>')).toBeNull();
  });

  it("sends nothing when the browser asks not to be tracked", () => {
    expect(optedOut({ doNotTrack: "1" })).toBe(true);
    expect(optedOut({ globalPrivacyControl: true })).toBe(true);
    expect(optedOut({ doNotTrack: "0" })).toBe(false);
    expect(optedOut({})).toBe(false);
  });

  it("sends the page path without the query string", () => {
    const view = pageView(ID, page, device);
    expect(view).toEqual({
      type: "event",
      payload: {
        website: ID,
        hostname: "www.example.lt",
        language: "lt",
        screen: "390x844",
        title: "Paieška",
        url: "/paieska/",
        referrer: "",
      },
    });
  });

  it("names the website the visitor came from, and nothing more about it", () => {
    const from = (referrer: string) => pageView(ID, { ...page, referrer }, device).payload.referrer;
    expect(from("https://www.google.com/search?q=karo+akademija")).toBe("https://www.google.com/");
    expect(from("https://www.example.lt/stojantiesiems/")).toBe("");
    expect(from("android-app://com.example/")).toBe("");
    expect(from("not an address")).toBe("");
  });
});
