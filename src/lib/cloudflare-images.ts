export function getImageUrl(imageId: string, variant: "public" | "thumbnail") {
  return `https://imagedelivery.net/${process.env.CLOUDFLARE_IMAGES_ACCOUNT_ID}/${imageId}/${variant}`
}