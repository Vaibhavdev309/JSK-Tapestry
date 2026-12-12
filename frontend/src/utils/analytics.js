// Analytics: Google Analytics 4 (loaded in index.html) and, optionally, the
// Meta (Facebook/Instagram) Pixel when VITE_META_PIXEL_ID is set.
//
// GA4 event names follow Google's recommended e-commerce events, so they show
// up in GA4's built-in reports. Each one is also sent to the Meta Pixel under
// Meta's standard name, so Instagram/Facebook ads can optimise for it.

const CURRENCY = "INR";
const META_PIXEL_ID = (import.meta.env.VITE_META_PIXEL_ID || "").trim();

const META_EVENTS = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  generate_lead: "Lead",
  begin_checkout: "InitiateCheckout",
  purchase: "Purchase",
  sign_up: "CompleteRegistration",
  contact: "Contact",
  search: "Search",
};

let metaReady = false;

const initMetaPixel = () => {
  if (!META_PIXEL_ID || metaReady || typeof window === "undefined") return;
  /* eslint-disable */
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  /* eslint-enable */
  window.fbq("init", META_PIXEL_ID);
  metaReady = true;
};

/** Product → GA4 item. Price is only included when known (e.g. after approval). */
export const toItem = (product, { size, quantity, price } = {}) => ({
  item_id: String(product?._id || product?.id || ""),
  item_name: product?.name || "Tapestry",
  item_brand: "JSK Handloom",
  ...(product?.category && { item_category: product.category }),
  ...(product?.subCategory && { item_category2: product.subCategory }),
  ...(size && { item_variant: size }),
  ...(quantity && { quantity }),
  ...(price != null && { price: Number(price) }),
});

/** Send an event to GA4 and (if configured) the Meta Pixel. Never throws. */
export const track = (event, params = {}) => {
  try {
    window.gtag?.("event", event, params);
    const metaName = META_EVENTS[event];
    if (metaReady && metaName) {
      const metaParams = {};
      if (params.value != null) {
        metaParams.value = params.value;
        metaParams.currency = params.currency || CURRENCY;
      }
      if (params.items?.length) {
        metaParams.content_ids = params.items.map((i) => i.item_id);
        metaParams.content_type = "product";
        metaParams.contents = params.items.map((i) => ({ id: i.item_id, quantity: i.quantity || 1 }));
      }
      if (params.search_term) metaParams.search_string = params.search_term;
      window.fbq("track", metaName, metaParams);
    }
  } catch {
    // analytics must never break the shop
  }
};

/** Called on every route change (index.html sets send_page_view: false). */
export const trackPageView = () => {
  try {
    window.gtag?.("event", "page_view", {
      page_location: window.location.href,
      page_path: window.location.pathname + window.location.search,
      page_title: document.title,
    });
    if (metaReady) window.fbq("track", "PageView");
  } catch {
    // ignore
  }
};

let clicksBound = false;

/** Start analytics once: Meta Pixel + tracking of call/WhatsApp/email clicks. */
export const initAnalytics = () => {
  initMetaPixel();
  if (clicksBound || typeof document === "undefined") return;
  clicksBound = true;
  document.addEventListener(
    "click",
    (e) => {
      const link = e.target?.closest?.("a[href]");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      let method = null;
      if (href.startsWith("tel:")) method = "phone";
      else if (/wa\.me|whatsapp/i.test(href)) method = "whatsapp";
      else if (href.startsWith("mailto:")) method = "email";
      if (method) track("contact", { method, link_url: href });
    },
    { capture: true }
  );
};
