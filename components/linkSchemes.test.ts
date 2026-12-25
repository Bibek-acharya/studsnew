import { addLinkSchemes } from "./richTextUtils";

const href = (value: string) => addLinkSchemes(`<a href="${value}">x</a>`);

describe("addLinkSchemes", () => {
  it("adds https to bare web addresses and mailto to bare emails", () => {
    expect(href("www.nec.gov.np")).toBe('<a href="https://www.nec.gov.np">x</a>');
    expect(href("tu.edu.np/notices")).toBe('<a href="https://tu.edu.np/notices">x</a>');
    expect(href("info@mec.gov.np")).toBe('<a href="mailto:info@mec.gov.np">x</a>');
  });

  it("leaves real links and relative paths alone", () => {
    for (const value of ["https://a.com", "mailto:a@b.com", "tel:123", "/news/a.com", "#top", "page.html"]) {
      expect(href(value)).toBe(`<a href="${value}">x</a>`);
    }
  });
});
