import type { Metadata } from "next";
import { APP_NAME, SITE_URL } from "@/constants";

interface BuildMetadataInput {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  image?: string;
  noIndex?: boolean;
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  tags?: string[];
}

/** Builds complete page metadata: title, canonical URL, robots, Open Graph and Twitter tags. */
function buildMetadata({
  title,
  description,
  path,
  type = "website",
  image,
  noIndex = false,
  publishedTime,
  modifiedTime,
  authors,
  tags,
}: BuildMetadataInput): Metadata {
  const url = new URL(path, SITE_URL).toString();
  const images = image ? [{ url: image, alt: title }] : undefined;
  const fullTitle = title === APP_NAME ? title : `${title} | ${APP_NAME}`;

  return {
    title: fullTitle,
    description,
    alternates: { canonical: url },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: APP_NAME,
      locale: "en_NG",
      images,
      ...(type === "article"
        ? { type: "article", publishedTime, modifiedTime, authors, tags }
        : { type: "website" }),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: fullTitle,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export { buildMetadata };
