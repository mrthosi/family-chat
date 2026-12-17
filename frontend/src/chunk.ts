// Loading the on-demand code files (chunks) of the panel.
//
// Chunk file names change with every release. A page that was opened before
// an update still runs the old code, which asks for the old file names; those
// files are gone, so the import fails. Reloading the page once brings the new
// code, which knows the new names.

const RELOADED_AT = "family-chat-chunk-reload";
const RETRY_AFTER_MS = 60_000;

/** Whether an error is a failed fetch of a code file (wording differs per browser). */
export function isChunkError(err: unknown): boolean {
  const message = String((err as { message?: string })?.message ?? err);
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch module/i.test(
    message,
  );
}

/** Import a chunk; if its file is gone after an update, reload the page once. */
export async function loadChunk<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (err) {
    if (isChunkError(err)) {
      let last = 0;
      try {
        last = Number(sessionStorage.getItem(RELOADED_AT) ?? 0);
        if (Date.now() - last > RETRY_AFTER_MS) sessionStorage.setItem(RELOADED_AT, String(Date.now()));
      } catch {
        // Storage blocked: still reload, the guard just will not work.
      }
      if (Date.now() - last > RETRY_AFTER_MS) {
        window.location.reload();
        return new Promise<T>(() => undefined); // the page is going away
      }
    }
    throw err;
  }
}
