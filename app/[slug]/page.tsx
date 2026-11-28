// Legacy product URL /:slug uses the same server loader as /products/:slug.
// Keep existing product links working; do not remap to the old single-image model.
export { default } from "../products/[slug]/page";
