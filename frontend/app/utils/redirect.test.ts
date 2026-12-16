import { describe, it, expect } from "vitest";
import { safeNextPath, loginHref } from "./redirect";

describe("safeNextPath", () => {
  it("accepts same-site paths", () => {
    expect(safeNextPath("/product/abc")).toBe("/product/abc");
    expect(safeNextPath("%2Fcategory%2Fx%3Fsort%3Dnew")).toBe("/category/x?sort=new");
  });

  it("rejects anything that could leave the site", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "%2F%2Fevil.example", "product/abc"]) {
      expect(safeNextPath(bad)).toBeNull();
    }
  });

  it("rejects empty, malformed and login loops", () => {
    for (const bad of [null, undefined, "", "%E0%A4%A", "/login", "/register?x=1", "/a\nb"]) {
      expect(safeNextPath(bad)).toBeNull();
    }
  });
});

describe("loginHref", () => {
  it("carries the current page", () => {
    expect(loginHref("/product/abc")).toBe("/login?next=%2Fproduct%2Fabc");
  });
  it("falls back to plain /login", () => {
    expect(loginHref("https://evil.example")).toBe("/login");
  });
});
