// @vitest-environment node
import { describe, expect, test } from "vitest";
import { HOME_DESCRIPTION, HOME_TITLE, SITE_URL, homeJsonLd, pageMetadata } from "./seo";

describe("pageMetadata", () => {
  test("una página con título: canonical propia, y Open Graph y X con su título completo, descripción e imagen", () => {
    const metadata = pageMetadata({ title: "Ingresar", description: "Ingresa a tu cuenta.", path: "/ingresar" });
    expect(metadata.title).toBe("Ingresar");
    expect(metadata.alternates).toEqual({ canonical: "/ingresar" });
    expect(metadata.openGraph).toMatchObject({
      title: "Ingresar | Libtual",
      description: "Ingresa a tu cuenta.",
      url: "/ingresar",
      images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
    });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image", title: "Ingresar | Libtual", images: [{ url: "/opengraph-image" }] });
  });

  test("la portada no define título (usa el del layout) y se comparte con el de la portada", () => {
    const metadata = pageMetadata({ description: "Tu estantería.", path: "/" });
    expect(metadata).not.toHaveProperty("title");
    expect(metadata.openGraph).toMatchObject({ title: HOME_TITLE, url: "/" });
  });
});

describe("homeJsonLd", () => {
  test("describe el sitio y la aplicación web gratuita en español", () => {
    const data = JSON.parse(homeJsonLd());
    expect(data["@context"]).toBe("https://schema.org");
    expect(data["@graph"]).toEqual([
      { "@type": "WebSite", name: "Libtual", url: SITE_URL, inLanguage: "es" },
      {
        "@type": "WebApplication",
        name: "Libtual",
        url: SITE_URL,
        description: HOME_DESCRIPTION,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        inLanguage: "es",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "COP" },
      },
    ]);
  });

  test("escapa < para que el texto no pueda cerrar la etiqueta script", () => {
    const json = homeJsonLd("a </script> b");
    expect(json).not.toContain("<");
    expect(JSON.parse(json)["@graph"][1].description).toBe("a </script> b");
  });

  test("la descripción de la portada no promete ver a otros lectores", () => {
    expect(HOME_DESCRIPTION).not.toContain("otros lectores");
  });
});
