/**
 * api.js
 * Thin wrappers around Netlify Function endpoints.
 * All API keys stay server-side — these calls go to /.netlify/functions/*
 */

import { freshAuthHeaders, handleUnauthorized } from './session.js'

const BASE = '/.netlify/functions'

/* Every endpoint but /login requires a signed session. A 401 means the token
   is missing, forged or expired, so the only sensible next step is the login
   screen — do that here rather than in every caller. */
function checkAuth(res) {
  if (res.status === 401) { handleUnauthorized(); throw new Error('Sign in required') }
}

async function post(path, body) {
  const res  = await fetch(`${BASE}${path}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json', ...(await freshAuthHeaders()) },
    body:    JSON.stringify(body),
  })
  checkAuth(res)
  const text = await res.text()
  if (!text) throw new Error(`Empty response from ${path} (status ${res.status}). Check the function logs`)
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error(`Server error from ${path} (status ${res.status}): ${text.slice(0, 200)}`)
  }
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`)
  return data
}

async function get(path, params = {}) {
  const qs = new URLSearchParams(params).toString()
  const res = await fetch(`${BASE}${path}${qs ? `?${qs}` : ''}`, { headers: await freshAuthHeaders() })
  checkAuth(res)
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`)
  return data
}

// ── Login ────────────────────────────────────────────────────────
// The one public endpoint. Returns { step } for a name alone, or

// ── Client list ──────────────────────────────────────────────────
// Runs for a minute or two: netlify dev answers a -background function with 202
// at once, Vercel holds the request open. Either way the result is polled from
// copy-callback, and a rejected start (400/401/500) is surfaced straight away.
export const fetchSavedSuggestions = ({ locationId, month }) =>
  get('/campaign-suggestions', { locationId, month })

export const fetchSuggestionStatus = ({ month }) =>
  get('/campaign-suggestions', { month })

export const fetchClientSuggestionMonths = ({ locationId }) =>
  get('/campaign-suggestions', { locationId })

export const postSuggestionFeedback = ({ setId, target, rating, comment }) =>
  post('/campaign-suggestions', { setId, target, rating, comment })

export async function suggestCampaigns({ locationId, month }) {
  const jobId = crypto.randomUUID()
  let startError = null
  fetch(`${BASE}/suggest-campaigns-background`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await freshAuthHeaders()) },
    body: JSON.stringify({ jobId, locationId, month }),
  }).then(async res => {
    checkAuth(res)
    if (!res.ok && res.status !== 202) startError = new Error((await res.text()).slice(0, 300) || `Request failed: ${res.status}`)
  }).catch(err => { startError = err })

  for (let i = 0; i < 100; i++) {
    await new Promise(r => setTimeout(r, 3000))
    if (startError) throw startError
    const data = await get('/copy-callback', { jobId })
    if (data.status === 'done')  return data.suggestions
    if (data.status === 'error') throw new Error(data.error || 'Suggestion generation failed')
  }
  throw new Error('No suggestions after 5 minutes. Try again, and if it keeps happening check the function logs.')
}

/* Always A to Z, so every client list reads the same and a new client lands in its place. */
const byName = (a, b) => String(a?.name || '').localeCompare(String(b?.name || ''), undefined, { sensitivity: 'base' })
export const fetchClients = () =>
  get('/clients').then(list => Array.isArray(list) ? [...list].sort(byName) : list)

// ── Claude copy generation ───────────────────────────────────────
export const generateCopy = ({ client, prompt }) =>
  post('/generate-copy', { client, prompt })

// ── Google Drive images ──────────────────────────────────────────
export const fetchDriveImages = ({ folderId }) =>
  get('/get-drive-images', { folderId })

// ── GHL Media Library images ─────────────────────────────────────
// apiKey is optional: omit it and the function resolves it from locationId.
// It must be left out entirely rather than passed as undefined — URLSearchParams
// would serialise that as the string "undefined" and it would be used as a token.
export const fetchGhlImages = ({ locationId, apiKey, folderId }) =>
  get('/fetch-ghl-images', {
    locationId,
    ...(apiKey   ? { apiKey }   : {}),
    ...(folderId ? { folderId } : {}),
  })

// ── Push custom values to GHL (legacy) ───────────────────────────
export const pushToGHL = ({ client, renderedHtml, generatedCopy, selectedImages, templateId, locationId }) =>
  post('/push-to-ghl', { client, renderedHtml, generatedCopy, selectedImages, templateId, locationId })

// ── Push full HTML template to GHL ───────────────────────────────
export const pushHtmlToGHL = ({ client, renderedHtml, generatedCopy, templateId, locationId, folderId, templateLabel }) =>
  post('/push-html-to-ghl', { client, renderedHtml, generatedCopy, templateId, locationId, folderId, templateLabel })

// ── Send rendered HTML to the fixed test inbox via GHL ───────────
// Sender + recipient are hardcoded server-side; only html/subject are sent.
export const sendTestEmail = ({ html, subject }) =>
  post('/send-test-email', { html, subject })

// ── Google Chat notification ─────────────────────────────────────
export const notifyChat = ({ clientName, previewUrl, approvedBy }) =>
  post('/notify-chat', { clientName, previewUrl, approvedBy })

// ── Welcome Flow: save an email to email_wf_emails ───────────────
// Pass dbId to update the row a previous push created. Without one, `week`
// identifies the row instead: the server upserts on (client_id, week), so
// re-running a week overwrites it rather than adding a second row.
export const wfPushEmail = ({ clientId, clientName, position, week, dbId, email }) =>
  post('/wf-push-email', { clientId, clientName, position, week, dbId, email })

// Repeat Booking: one row per client per email (1-3) in rb_emails on the shared
// project. Saving again replaces that row. Written as the signed-in person.
export const rbSaveEmail = ({ clientName, locationId, folderUrl, folderId, emailNumber, renderedHtml, email, status }) =>
  post('/rb-save-email', { clientName, locationId, folderUrl, folderId, emailNumber, renderedHtml, email, status })

// ── Welcome Flow copy generation ─────────────────────────────────
// Only the week number goes over the wire; the server resolves it to that
// week's n8n webhook so the URLs never reach the browser.
export const wfGenerateCopy = ({ week, prompt, clientName, locationId }) =>
  post('/wf-generate-copy', { week, prompt, clientName, locationId })

// Emails moved to Claude: runs for one to three minutes and stores its result
// under jobId, so the caller fires it and polls copy-callback as for n8n. A
// Netlify background function (hence the name): netlify dev stops ordinary
// ones at 30s. On Vercel the API router runs it with a 300s limit.
export const wfClaudeCopy = ({ jobId, week, prompt, clientName }) =>
  post('/wf-claude-copy-background', { jobId, week, prompt, clientName })

// ── Logo upload → GHL media library + save logo_url to Email_Client_API ──
// apiKey is optional: omit it and the function resolves it from locationId.
export const uploadLogo = ({ base64, mimeType, fileName, locationId, apiKey, clientRowIndex }) =>
  post('/upload-logo', { base64, mimeType, fileName, locationId, apiKey, clientRowIndex })

// ── AI template recommendation + auto-bold ───────────────────────
export const recommendTemplate = ({ copy }) =>
  post('/recommend-template', { copy })

// ── AI image focal-point detection ───────────────────────────────
export const analyzeImageFocal = ({ imageUrl }) =>
  post('/analyze-image-focal', { imageUrl })

// ── HTML → PNG via server (html2image.net → Puppeteer fallback) ──
export const htmlToImage = ({ html, width, height, locationId, apiKey, transparent }) =>
  post('/html-to-image', { html, width, height, locationId, apiKey, transparent })

// ── Upload base64 PNG to GHL Media Library ────────────────────────
export const uploadScreenshot = ({ base64, locationId }) =>
  post('/upload-screenshot', { base64, locationId })

// ── HTML → PNG client-side (browser renders → uploads to GHL) ────
// Fallback when server-side rendering APIs are unavailable.
// Requires: locationId from the campaign store, and the GHL_API_KEY env var.

// Pre-fetches every external image URL in the HTML (both src="..." and url('...'))
// through the proxy, converts them to base64 data URLs, and inlines them.
// This makes the HTML fully self-contained so html-to-image can render it without CORS issues.
async function inlineAllImages(html) {
  const urls = new Set()
  for (const [, u] of html.matchAll(/src="(https?:\/\/[^"]+)"/g))       urls.add(u)
  for (const [, u] of html.matchAll(/url\('(https?:\/\/[^']+)'\)/g))    urls.add(u)
  for (const [, u] of html.matchAll(/url\("(https?:\/\/[^"]+)"\)/g))    urls.add(u)

  const cache = {}
  await Promise.all([...urls].map(async url => {
    try {
      const res = await fetch(`/.netlify/functions/proxy-image?url=${encodeURIComponent(url)}`, { headers: await freshAuthHeaders() })
      if (!res.ok) return
      const blob   = await res.blob()
      const reader = new FileReader()
      const dataUrl = await new Promise((resolve, reject) => {
        reader.onload  = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
      cache[url] = dataUrl
    } catch (e) {
      console.warn('[inlineAllImages] Failed to inline:', url, e.message)
    }
  }))

  let result = html
  for (const [url, dataUrl] of Object.entries(cache)) {
    // Replace every occurrence (src, url(), etc.)
    result = result.split(url).join(dataUrl)
  }
  return result
}

export async function htmlToImageClient({ html, width, height, locationId }) {
  if (!locationId) throw new Error('locationId is required for client-side image generation')

  // 1. Inline all external images as base64 so html-to-image never needs CORS
  const inlinedHtml = await inlineAllImages(html)

  // 2. Extract <style> blocks and <body> content
  const styleBlocks = (inlinedHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || [])
    .map(s => s.replace(/<style[^>]*>/i, '').replace(/<\/style>/i, ''))
    .join('\n')
  const bodyMatch   = inlinedHtml.match(/<body[^>]*>([\s\S]*)<\/body>/i)
  const bodyContent = bodyMatch ? bodyMatch[1] : inlinedHtml

  // 3. Mount in a fixed off-screen container (left: far negative keeps it out of view
  //    but still painted by the browser — negative top can skip paint in some browsers)
  const styleEl = document.createElement('style')
  styleEl.textContent = styleBlocks
  document.head.appendChild(styleEl)

  const wrapper = document.createElement('div')
  wrapper.style.cssText = [
    'position:fixed',
    'top:0',
    `left:-${width + 400}px`,   // far off-screen left — painted but not visible
    `width:${width}px`,
    `height:${height}px`,
    'overflow:hidden',
    'background:#ffffff',
    'pointer-events:none',
  ].join(';')
  wrapper.innerHTML = bodyContent
  document.body.appendChild(wrapper)

  try {
    // 4. Wait for any remaining img elements to finish loading
    const imgs = [...wrapper.querySelectorAll('img')]
    await Promise.all(imgs.map(img =>
      img.complete
        ? Promise.resolve()
        : new Promise(resolve => { img.onload = resolve; img.onerror = resolve })
    ))
    // Let the browser finish painting transforms / gradients
    await new Promise(r => setTimeout(r, 400))

    // 5. Capture with html-to-image
    const { toPng } = await import('html-to-image')
    const dataUrl = await toPng(wrapper, { width, height, pixelRatio: 2, skipAutoScale: true })

    // 6. Upload PNG to GHL Media Library → get a hosted URL
    const base64 = dataUrl.split(',')[1]
    const res    = await fetch('/.netlify/functions/upload-screenshot', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', ...(await freshAuthHeaders()) },
      body:    JSON.stringify({ base64, locationId }),
    })
    const data = await res.json()
    if (!res.ok || !data.url) throw new Error(data.error || 'Screenshot upload failed')
    return { url: data.url }
  } finally {
    document.body.removeChild(wrapper)
    document.head.removeChild(styleEl)
  }
}

// ── Google Sheets logging ─────────────────────────────────────────
// Pass { client, variations } to log all 3 at once (after generation)
// Pass { client, generatedCopy, variationLabel } to log the selected one (on approval)
export const logToSheets = (payload) =>
  post('/log-to-sheets', payload)

// ── Footer data from brand board sheet ───────────────────────────
export const fetchFooterData = ({ clientName }) =>
  get('/fetch-footer-data', { clientName })

// ── Feedback → Google Doc ─────────────────────────────────────────
export const submitFeedback = ({ section, feedback, clientName }) =>
  post('/submit-feedback', { section, feedback, clientName })

// ── Welcome-flow feedback → its own Sheet / Doc ──────────────────
export const submitWfFeedback = (payload) =>
  post('/wf-submit-feedback', payload)

// ── Welcome-flow client feedback marked fixed (shared project) ──
// ── Weekly Email Campaign: saved clients and emails (weekly-data) ──
export const weeklyClient       = (locationId) => get('/weekly-data', { kind: 'client', locationId })
export const saveWeeklyClient   = (client)     => post('/weekly-data', { kind: 'client', client })
export const weeklyEmails       = (q = '')     => get('/weekly-data', { kind: 'emails', q })
export const weeklyEmail        = ({ id, code }) => get('/weekly-data', id ? { kind: 'email', id } : { kind: 'email', code })
export const saveWeeklyEmail    = (payload)    => post('/weekly-data', { kind: 'email', ...payload })

export const wfFeedbackFixedList = (clientName = '') => get('/wf-feedback-fixed', clientName ? { clientName } : {})
export const wfMarkFeedbackFixed = ({ wfEmailId, clientName, emailNumber, noteText, fixed }) =>
  post('/wf-feedback-fixed', { wfEmailId, clientName, emailNumber, noteText, fixed })

/* Welcome Email 4: where its map line starts on the header photo. */
export const routeStart = ({ imageUrl }) =>
  post('/route-start', { imageUrl })

/* Welcome Email 8: two short captions for its snapshots, written from the photos. */
export const snapshotCaptions = ({ photos, words }) =>
  post('/wf-snapshot-captions', { photos, words })

/* The image pickers' carousel photos tab. */
export const fetchCarouselImages = ({ locationId }) => get('/carousel-images', { locationId })
