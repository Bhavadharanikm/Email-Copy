/**
 * outlookCheck — flags HTML that Windows Outlook is known to mangle.
 *
 * Outlook on Windows renders with Word. Word ignores display:none on images,
 * ignores CSS sizing on images and ignores @media. Each of these has already
 * reached a client once (CRITIQUE.md entry 18), so the final HTML is scanned
 * at the approve step and every hazard is listed before the push. Nothing is
 * blocked: the list is a warning, and the team decides.
 *
 * Returns [] when the HTML is clean, otherwise short sentences for the UI.
 */

const IMG       = /<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi
const MSO_OPEN  = '<!--[if !mso]><!-- -->'

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*["']?([^"'\\s>]+)`, 'i'))
  return m ? m[1] : ''
}

export function outlookIssues(html) {
  if (!html) return []
  const s = String(html)
  const issues = []
  let hidden = 0, unsized = 0, tracking = 0, floating = 0
  let m
  IMG.lastIndex = 0
  while ((m = IMG.exec(s))) {
    const tag = m[0]
    const w = attr(tag, 'width'), h = attr(tag, 'height')
    const tiny = (w && Number(w) <= 1) || (h && Number(h) <= 1)
    if (tiny) { tracking++; continue }
    if (/display:\s*none/i.test(tag)) {
      const wrapped = s.slice(Math.max(0, m.index - MSO_OPEN.length), m.index) === MSO_OPEN
      if (!wrapped) hidden++
      continue
    }
    if (/position:\s*absolute/i.test(tag)) { floating++; continue }
    if (!w) unsized++
  }
  if (hidden)  issues.push(`${hidden} hidden image${hidden > 1 ? 's' : ''} will show in Outlook. Re-open the preview to fix ${hidden > 1 ? 'them' : 'it'}.`)
  if (unsized) issues.push(`${unsized} image${unsized > 1 ? 's have' : ' has'} no set width and will show at full size in Outlook. Re-open the preview to fix ${unsized > 1 ? 'them' : 'it'}.`)
  if (floating) issues.push(`${floating} image${floating > 1 ? 's are' : ' is'} not baked yet, so Outlook can't lay ${floating > 1 ? 'them' : 'it'} out. Run Generate images in the preview.`)
  if (!s.includes('<!--outlook-hardened-->')) issues.push('Rendered before the Outlook fixes were added. Re-open the preview to update it.')
  void tracking
  return issues
}
