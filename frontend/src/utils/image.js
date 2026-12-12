// Product images live on Cloudinary, which can resize and re-encode on the fly
// by adding a transformation to the URL. Lists and thumbnails ask for small,
// compressed images so pages load fast; the product page asks for full HD.
//
//   https://res.cloudinary.com/<cloud>/image/upload/v123/abc.jpg
//   → https://res.cloudinary.com/<cloud>/image/upload/f_auto,q_auto,c_limit,w_480/v123/abc.jpg
//
// f_auto picks WebP/AVIF when the browser supports it, q_auto picks a quality
// that looks the same but weighs less, c_limit never upscales a small image.

export const IMAGE_SIZES = {
  thumb: 200, // small thumbnails (cart, orders, image pickers)
  card: 480, // product cards and grids (sharp on 2x screens at ~240px)
  full: 1920, // product page main image and zoom (full HD)
};

const CLOUDINARY_UPLOAD = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

export const productImage = (url, size = "card") => {
  if (!url || typeof url !== "string") return url;
  const match = url.match(CLOUDINARY_UPLOAD);
  if (!match) return url; // not a Cloudinary URL: use as is
  const [, base, rest] = match;
  // Leave URLs that already carry a transformation (e.g. "w_300,c_fill/...").
  const firstSegment = rest.split("/")[0];
  if (/^[a-z]{1,4}_/.test(firstSegment) && firstSegment.includes("_")) return url;
  const width = IMAGE_SIZES[size] ?? IMAGE_SIZES.card;
  const quality = size === "full" ? "q_auto:good" : "q_auto";
  return `${base}f_auto,${quality},c_limit,w_${width}/${rest}`;
};
