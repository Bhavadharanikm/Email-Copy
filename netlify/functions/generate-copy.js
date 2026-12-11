/**
 * POST /.netlify/functions/generate-copy
 * Body: { client, brief }
 * Returns: { jobId }  ← immediately, before n8n finishes
 *
 * Flow (Option B — async):
 *   1. This function generates a jobId
 *   2. Fetches brand data from Google Sheet (client name lookup)
 *   3. POSTs to N8N_COPY_WEBHOOK_URL with { jobId, ...brief, ...clientBrand, brandData }
 *   4. n8n responds 200 immediately (does NOT use "Respond to Webhook")
 *   5. n8n processes copy in the background (35–45s, no problem)
 *   6. n8n POSTs result to /.netlify/functions/copy-callback
 *   7. Dashboard polls /copy-callback?jobId=XXX every 2s until done
 *
 * Required env var: N8N_COPY_WEBHOOK_URL
 */
import { withAuth } from './_auth.js'
import { startCopyJob, todayText, dateLine } from './_copyStart.js'
export { todayText, dateLine }

const rawHandler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' }
  }

  try {
    const { client, prompt } = JSON.parse(event.body)

    const { jobId, brandData, stub } = await startCopyJob({ client, prompt })
    // ── Stub mode (no webhook URL set): the dashboard falls back to sample copy
    if (stub) {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, _stub: true }),
      }
    }

    // Return jobId + brandData to the dashboard — polling starts immediately
    // brandData is applied to the template right away (no need to wait for n8n)
    return {
      statusCode: 200,
      headers:    { 'Content-Type': 'application/json' },
      body:       JSON.stringify({ jobId, brandData }),
    }
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    }
  }
}


export const handler = withAuth(rawHandler)
