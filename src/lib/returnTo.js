/**
 * returnTo — the page a signed-out visitor was trying to open, so signing in
 * brings them back to it (a saved-email link from the Admin board, say)
 * instead of the home page. Kept in sessionStorage, which survives the Google
 * sign-in round trip in the same tab.
 */
const KEY = 'hgm-return-to'

export function rememberReturnTo(path) {
  try { if (path && path.startsWith('/') && !path.startsWith('/login')) sessionStorage.setItem(KEY, path) } catch { /* storage off */ }
}

/* Only same-site paths: never "//elsewhere". */
export function readReturnTo() {
  try {
    const p = sessionStorage.getItem(KEY) || ''
    return p.startsWith('/') && !p.startsWith('//') ? p : '/'
  } catch { return '/' }
}

export function clearReturnTo() {
  try { sessionStorage.removeItem(KEY) } catch { /* storage off */ }
}
