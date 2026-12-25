import { metaDescription } from "../lib/seo/text";

describe("metaDescription", () => {
  const first = "<p>Bhaktapur Multiple Campus is a public campus affiliated to Tribhuvan University.</p>";

  it("keeps whole sentences within the limit", () => {
    const result = metaDescription(`${first} ${"word ".repeat(40)}end.`, "fallback");
    expect(result).toBe("Bhaktapur Multiple Campus is a public campus affiliated to Tribhuvan University.");
  });

  it("falls back rather than cutting mid-sentence", () => {
    expect(metaDescription("word ".repeat(60), "fallback")).toBe("fallback");
    expect(metaDescription("", "fallback")).toBe("fallback");
  });
});
