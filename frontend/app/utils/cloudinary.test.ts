import { describe, it, expect } from "vitest";
import { cldUrl, cldSrcSet, isCloudinary } from "./cloudinary";

const SRC = "https://res.cloudinary.com/dzf1dokke/image/upload/v1782444452/proteinapp/products/apmardkl39nbgcy6f80f.jpg";

describe("cldUrl", () => {
  it("adds format, quality, limit and width after /upload/", () => {
    expect(cldUrl(SRC, 480)).toBe(
      "https://res.cloudinary.com/dzf1dokke/image/upload/f_auto,q_auto,c_limit,w_480/v1782444452/proteinapp/products/apmardkl39nbgcy6f80f.jpg",
    );
  });

  it("leaves other hosts and blob/data previews alone", () => {
    for (const u of ["https://example.com/a.jpg", "blob:http://localhost/1", "data:image/png;base64,AAA", "/icons/icon.png"]) {
      expect(cldUrl(u, 480)).toBe(u);
      expect(cldSrcSet(u)).toBe("");
    }
  });

  it("rounds fractional widths", () => {
    expect(cldUrl(SRC, 333.4)).toContain("w_333/");
  });
});

describe("cldSrcSet", () => {
  it("lists widths up to the cap", () => {
    const s = cldSrcSet(SRC, 480);
    expect(s.split(", ")).toHaveLength(4);
    expect(s).toContain("w_160/");
    expect(s.endsWith(" 480w")).toBe(true);
    expect(s).not.toContain("w_640/");
  });
});

describe("isCloudinary", () => {
  it("requires the res.cloudinary.com upload path", () => {
    expect(isCloudinary(SRC)).toBe(true);
    expect(isCloudinary("https://res.cloudinary.com/x/video/upload/a.mp4")).toBe(false);
    expect(isCloudinary(null)).toBe(false);
  });
});
