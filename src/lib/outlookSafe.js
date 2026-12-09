/**
 * outlookSafe — keeps mobile-only images out of Windows Outlook.
 *
 * Some welcome-flow templates carry two heroes: a desktop one and a mobile
 * one hidden with display:none and shown by a media query on small screens.
 * Outlook on Windows renders with Word, which ignores that hiding, so it drew
 * both side by side. Each hidden image is wrapped in a conditional comment
 * that Word skips entirely, and given mso-hide:all as a second guard. Every
 * other client sees exactly what it saw before.
 */
const HIDDEN_IMG = /<img\b[^>]*display:\s*none[^>]*>/gi
const OPEN  = '<!--[if !mso]><!-- -->'
const CLOSE = '<!--<![endif]-->'

export function hideFromOutlook(html) {
  if (!html || !HIDDEN_IMG.test(html)) return html
  HIDDEN_IMG.lastIndex = 0
  return String(html).replace(HIDDEN_IMG, (tag, at, whole) => {
    if (whole.slice(Math.max(0, at - OPEN.length), at) === OPEN) return tag   // already wrapped
    const guarded = /mso-hide/i.test(tag) ? tag : tag.replace(/display:\s*none;?/i, 'display:none;mso-hide:all;')
    return `${OPEN}${guarded}${CLOSE}`
  })
}

/**
 * outlookHarden — the Outlook-only scaffolding every well-built email carries,
 * added to the final HTML. Everything here sits inside Outlook conditional
 * comments or on the <html> tag, so Gmail, Apple Mail and the rest see the
 * email exactly as before.
 *
 *  1. Office settings: AllowPNG keeps the baked PNGs as PNGs, and 96 DPI stops
 *     Outlook on a high-DPI PC scaling them past the column.
 *  2. Web-font links and @font-face hidden from Outlook. When Outlook sees a
 *     font it cannot load it falls back to Times New Roman instead of the next
 *     font in the stack; hiding the loader lets the stack work (Lora -> Georgia).
 *  3. A ghost table pins the email to 600px. Outlook ignores max-width, so the
 *     live text sections would otherwise stretch to the reading-pane width.
 */
const MSO_NS = ' xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"'
const MSO_HEAD = '<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:AllowPNG/><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->'
const GHOST_OPEN  = '<!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->'
const GHOST_CLOSE = '<!--[if mso]></td></tr></table><![endif]-->'
const NOT_MSO_OPEN = '<!--[if !mso]><!-->'
const NOT_MSO_CLOSE = '<!--<![endif]-->'
const FONT_LOADER = /<link\b[^>]*(?:fonts\.googleapis|rel=["']stylesheet["'])[^>]*>|<style>[^<]*@font-face[\s\S]*?<\/style>/gi

/* Alt text is plain text. A bolded CTA ("Use Code **WELCOME100**") reached the
   button image's alt as <strong> tags: shown literally when images are off, and
   its ">" cut the Outlook check's tag scan short so it reported a missing width. */
export function cleanAlts(html) {
  return String(html).replace(/\salt="([^"]*)"/g, (m, v) =>
    /[<>*]/.test(v) ? ` alt="${v.replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/[<>]/g, '')}"` : m)
}

export function outlookHarden(html) {
  if (!html) return html
  html = cleanAlts(html)
  if (html.includes('<!--outlook-hardened-->')) return html
  let out = String(html)
  out = out.replace(/<html(?![^>]*xmlns:o)([^>]*)>/i, `<html$1${MSO_NS}>`)
  out = out.replace(/<head>/i, `<head>${MSO_HEAD}<!--outlook-hardened-->`)
  out = out.replace(FONT_LOADER, (tag, at, s) =>
    s.slice(Math.max(0, at - NOT_MSO_OPEN.length), at) === NOT_MSO_OPEN ? tag : `${NOT_MSO_OPEN}${tag}${NOT_MSO_CLOSE}`)
  out = out.replace(/(<body\b[^>]*>)/i, `$1${GHOST_OPEN}`).replace(/<\/body>/i, `${GHOST_CLOSE}</body>`)
  return out
}
