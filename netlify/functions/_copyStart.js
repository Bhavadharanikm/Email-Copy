/**
 * _copyStart — the start of the weekly Generate Copy, shared by the button
 * (generate-copy.js) and the Admin board's pickup (board-pickup.js), so both
 * send n8n exactly the same thing.
 *
 *   startCopyJob({ client, prompt }) -> { jobId, brandData }  or  { stub: true }
 *
 * It looks the client up on the brand board sheet, fires the n8n copy workflow
 * with a fresh job id and today's date, and returns at once. n8n posts the copy
 * to copy-callback, which stores it in copy_jobs under that job id.
 */
import { randomUUID, createSign } from 'crypto'

/* One spreadsheet for every email flow: "Email, Reel, Carousel & Story Automation". */
const SPREADSHEET_ID = '1Bw-tihbhF0EQzqEoYyLf7NLjhTnrAJPe_Yxqe17znxQ'
const SHEET_NAME     = "'Email Branding & Components'"

async function getGoogleToken() {
  const email      = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
  const privateKey = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n')
  if (!email || !privateKey) return null

  const now     = Math.floor(Date.now() / 1000)
  const header  = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(JSON.stringify({
    iss: email, scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
    aud: 'https://oauth2.googleapis.com/token', exp: now + 3600, iat: now,
  })).toString('base64url')

  const sign = createSign('RSA-SHA256')
  sign.update(`${header}.${payload}`)
  const jwt = `${header}.${payload}.${sign.sign(privateKey, 'base64url')}`

  const res  = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`,
  })
  const data = await res.json()
  return data.access_token || null
}

export async function fetchBrandData(clientName) {
  try {
    const token = await getGoogleToken()
    if (!token) return null

    const url = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(SHEET_NAME)}`
    const res  = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) return null

    const data  = await res.json()
    const rows  = (data.values || []).slice(1)
    const norm  = clientName.trim().toLowerCase()
    const row   = rows.find(r => (r[0] || '').trim().toLowerCase() === norm)
    if (!row) return null

    return {
      found:          true,
      bgColor:        row[1]?.trim() || '',
      buttonColor:    row[2]?.trim() || '',
      secondaryColor: row[3]?.trim() || '',
      contactInfo:    row[4]?.trim() || '',
      footerText:     row[5]?.trim() || '',
      instagramUrl:   row[6]?.trim() || '',
      facebookUrl:    row[7]?.trim() || '',
      tiktokUrl:      row[8]?.trim() || '',
      websiteUrl:     row[9]?.trim() || '',
      contactNumber:  row[10]?.trim() || '',
      eyebrowFont:    row[11]?.trim() || '',
      titleFont:      row[12]?.trim() || '',
      bodyFont:       row[13]?.trim() || '',
      buttonFont:     row[14]?.trim() || '',
      fontFileLink:   row[15]?.trim() || '',
    }
  } catch {
    return null
  }
}

/* Today's date in words, Eastern time, for the copy model. */
export function todayText() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/New_York' })
}
export function dateLine() {
  return `Today's date is ${todayText()}. Every date, season, holiday or year in the copy must be relative to today, and a stay or offer must never be placed in a year that has already passed. A date quoted from a guest's own story keeps its original date.`
}

export async function startCopyJob({ client, prompt }) {
  const n8nWebhookUrl = process.env.N8N_COPY_WEBHOOK_URL
  if (!n8nWebhookUrl) {
    console.warn('[generate-copy] N8N_COPY_WEBHOOK_URL not set — returning stub jobId.')
    return { jobId: `stub_${Date.now()}`, stub: true }
  }

  // ── Generate a unique job ID for this run ─────────────────────────────
  const jobId = randomUUID()

  // ── Fetch brand data from Google Sheet (non-blocking if it fails) ─────
  const brandData = await fetchBrandData(client.name)
  console.log(`[generate-copy] brandData for "${client.name}":`, brandData ? 'found' : 'not found')

  // ── Fire n8n and return immediately — do NOT await the copy ──────────
  const n8nRes = await fetch(n8nWebhookUrl, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jobId,
      callbackUrl: `${process.env.CALLBACK_BASE_URL || process.env.URL}/.netlify/functions/copy-callback`,
      // The brief as typed, with today's date added at the end. The model has
      // no clock: without this it wrote "early 2025 dates" in December 2026.
      prompt: `${prompt}\n\n${dateLine()}`,
      today:       todayText(),
      currentYear: new Date().getFullYear(),
      // Extra context n8n can use for brand-aware copy generation
      clientId:   client.id,
      clientName: client.name,
      locationId: client.ghl?.locationId || '',
      brandVoice: client.brand?.voice || '',
      brandData,  // colors, footer info, social links from Google Sheet
    }),
  })

  const n8nText = await n8nRes.text()
  console.log(`[generate-copy] n8n answered ${n8nRes.status} for job ${jobId}: ${n8nText.slice(0, 200)}`)
  if (!n8nRes.ok) throw new Error(`n8n webhook returned ${n8nRes.status}: ${n8nText}`)

  return { jobId, brandData, n8nStatus: n8nRes.status, n8nReply: n8nText.slice(0, 500) }
}
