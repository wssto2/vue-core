/**
 * A tab opened before a deploy asks for code-split chunks the deploy replaced: the import fails. The fix is the page
 * the new version serves, so the application reloads once instead of reporting the failure.
 */

// Chrome and Edge, Firefox, Safari; Safari when the server answers the missing chunk with its HTML page; and Vite's preload of a chunk's CSS.
const STALE_CHUNK = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|is not a valid JavaScript MIME type|Unable to preload CSS/i;

/** How long after a reload of ours a stale chunk is a real failure, not an old tab: the reload did not help. */
export const RELOAD_GRACE_MS = 10_000;

const KEY = "vue-core:new-version-reload";

/** Whether the error is the failed import of a chunk the server no longer has. */
export function isStaleChunk(error: unknown): boolean {
  return error instanceof Error && STALE_CHUNK.test(error.message);
}

export interface NewVersionReloader {
  /** True when the error is a stale chunk and the page is reloading (to `href` when given): the caller reports nothing. */
  (error: unknown, href?: string): boolean;
}

/** One application's reloader: it reloads at most once per failure burst and never twice within `RELOAD_GRACE_MS`. */
export function newVersionReloader(target: Pick<Window, "location" | "sessionStorage">, now: () => number = Date.now): NewVersionReloader {
  let reloading = false;
  return (error, href) => {
    if (!isStaleChunk(error)) return false;
    if (reloading) return true; // the other chunks of the same click
    try {
      const last = Number(target.sessionStorage.getItem(KEY));
      if (last > 0 && now() - last < RELOAD_GRACE_MS) return false;
      target.sessionStorage.setItem(KEY, String(now()));
    } catch {
      return false; // no storage, no loop guard: report instead
    }
    reloading = true;
    if (href) target.location.assign(href);
    else target.location.reload();
    return true;
  };
}
