// Cached pages that list public galleries, and how to clear them.
//
// Call this whenever a gallery is published, unpublished, renamed or deleted,
// so a gallery someone just made private doesn't linger on a cached page.

import { revalidatePath, revalidateTag } from "next/cache";

/** Tags the "Featured in" lookup on artwork pages. */
export const PUBLIC_GALLERIES_TAG = "public-galleries";

export function revalidatePublicGalleries(): void {
  revalidateTag(PUBLIC_GALLERIES_TAG);
  revalidatePath("/galleries");
  revalidatePath("/sitemap.xml");
}
