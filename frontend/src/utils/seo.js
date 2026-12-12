import { useEffect } from "react";

// Public address of the site, used for canonical links and share previews.
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://krishnatapestry.com").replace(/\/$/, "");
export const SITE_NAME = "JSK Handloom";
export const DEFAULT_IMAGE = `${SITE_URL}/images/og-image.jpg`;
export const DEFAULT_TITLE = "JSK Handloom | Handloom Tapestries & Wall Hangings";
export const DEFAULT_DESCRIPTION =
  "JSK Handloom – authentic handloom tapestries and wall hangings from Varanasi. Divine, festive and nature-inspired designs, handcrafted in India and delivered across India.";

// Default title/description per route. Product pages override these with the
// product's own details. Private pages (cart, account, checkout) are noindex.
const ROUTES = [
  [/^\/$/, { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION }],
  [
    /^\/collection\/?$/,
    {
      title: "Shop Handloom Tapestries & Wall Hangings | JSK Handloom",
      description:
        "Browse handloom tapestries and wall hangings by design and size – Ganesh ji, Krishna, festive and nature-inspired pieces, handcrafted in Varanasi.",
    },
  ],
  [
    /^\/about\/?$/,
    {
      title: "About Us – Jai Sri Krishna Handloom House, Varanasi | JSK Handloom",
      description:
        "The story of JSK Handloom (Jai Sri Krishna Handloom House), Varanasi: handloom tapestries woven with tradition and shipped across India.",
    },
  ],
  [
    /^\/contact\/?$/,
    {
      title: "Contact Us | JSK Handloom, Varanasi",
      description:
        "Call, WhatsApp or email JSK Handloom for orders, custom sizes and bulk enquiries. Bhawanipur Shivpur, Varanasi, Uttar Pradesh 221003.",
    },
  ],
  [
    /^\/faq\/?$/,
    {
      title: "FAQ – Sizes, Shipping, Exchanges & Price Requests | JSK Handloom",
      description:
        "Answers about tapestry sizes, care, shipping across India, our exchange policy and how price requests work at JSK Handloom.",
    },
  ],
  [
    /^\/privacy-policy\/?$/,
    { title: "Privacy Policy | JSK Handloom", description: "How JSK Handloom collects, uses and protects your personal information." },
  ],
  [
    /^\/terms\/?$/,
    {
      title: "Terms & Conditions | JSK Handloom",
      description: "Terms for shopping at JSK Handloom: orders, price requests, payments, shipping and our exchange-only policy.",
    },
  ],
  [
    /^\/(cart|login|orders|profile|place-order|verify-email|forgot-password|reset-password)(\/|$)/,
    { title: SITE_NAME, description: DEFAULT_DESCRIPTION, noindex: true },
  ],
  [/^\/collection\/.+/, { title: "Handloom Tapestry | JSK Handloom", description: DEFAULT_DESCRIPTION }],
];

export const routeDefaults = (pathname) => {
  const match = ROUTES.find(([pattern]) => pattern.test(pathname));
  return match ? match[1] : { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION };
};

const setMeta = (attr, key, content) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

const setCanonical = (href) => {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
};

const setJsonLd = (data) => {
  const id = "page-jsonld";
  let el = document.getElementById(id);
  if (!data) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
};

const absolute = (url) => {
  if (!url) return DEFAULT_IMAGE;
  if (/^https?:\/\//.test(url)) return url;
  return `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

/** Apply title, description, canonical, social tags, robots and JSON-LD. */
export const applySEO = ({ title, description, path, image, noindex = false, jsonLd = null, type = "website" }) => {
  const fullTitle = title || DEFAULT_TITLE;
  const desc = (description || DEFAULT_DESCRIPTION).replace(/\s+/g, " ").trim().slice(0, 160);
  const url = `${SITE_URL}${path || window.location.pathname}`;
  const img = absolute(image);

  document.title = fullTitle;
  setMeta("name", "description", desc);
  setMeta("name", "robots", noindex ? "noindex, follow" : "index, follow, max-image-preview:large");
  setCanonical(url);
  setMeta("property", "og:title", fullTitle);
  setMeta("property", "og:description", desc);
  setMeta("property", "og:url", url);
  setMeta("property", "og:image", img);
  setMeta("property", "og:type", type);
  setMeta("name", "twitter:title", fullTitle);
  setMeta("name", "twitter:description", desc);
  setMeta("name", "twitter:image", img);
  setJsonLd(jsonLd);
};

/** Hook for pages with their own details (e.g. a product). Re-applies when they change. */
export const useSEO = (seo, deps = []) => {
  useEffect(() => {
    if (seo) applySEO(seo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};

/** Breadcrumb JSON-LD helper: crumbs = [{ name, path }] */
export const breadcrumbJsonLd = (crumbs) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: c.name,
    item: `${SITE_URL}${c.path}`,
  })),
});

/** SEO details for a product page. The canonical URL is /collection/:id. */
export const productSeo = (product, imageUrl) => {
  const variant = [product.category, product.subCategory].filter(Boolean).join(" · ");
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Collection", path: "/collection" },
  ];
  if (product.category && product.subCategory) {
    crumbs.push({
      name: `${product.category} – ${product.subCategory}`,
      path: `/collection/${encodeURIComponent(product.category)}/${encodeURIComponent(product.subCategory)}`,
    });
  }
  crumbs.push({ name: product.name, path: `/collection/${product._id}` });
  return {
    title: `${product.name}${variant ? ` – ${variant}` : ""} | Handloom Tapestry | JSK Handloom`,
    description:
      (product.description && product.description.trim()) ||
      `${product.name}: handloom tapestry${variant ? ` (${variant})` : ""} handcrafted in Varanasi by JSK Handloom. Shipped across India.`,
    path: `/collection/${product._id}`,
    image: imageUrl,
    type: "product",
    jsonLd: breadcrumbJsonLd(crumbs),
  };
};
