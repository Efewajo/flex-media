/**
 * Client gallery photos use signed links that change on every visit and are
 * already resized at upload, so they skip Next's image optimizer.
 */
export function isSignedUrl(src: string) {
  return src.includes("/storage/v1/object/sign/");
}
