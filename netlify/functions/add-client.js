/**
 * POST /.netlify/functions/add-client   (the weekly page's Add client)
 * Body: { client_name, ghl_api_key, location_id, logo_url? }
 *
 * Adds the client to the studio, the Welcome Flow page and the Admin board's
 * Email tab, whichever lack it (_clientLists.js). Never adds one twice.
 * Returns: { success, name, locationId, existed, added, failed }
 */

import { withAuth } from './_auth.js'
import { addClient, authOf, ClientInputError } from './_clientLists.js'

const json = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

const rawHandler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' }
  try {
    const { client_name, ghl_api_key, location_id, logo_url } = JSON.parse(event.body || '{}')
    const { name, locationId, existed, added, failed } = await addClient(
      { name: client_name, apiKey: ghl_api_key, locationId: location_id, logoUrl: logo_url }, authOf(event))
    return json(200, { success: true, name, locationId, existed, added, failed })
  } catch (err) {
    if (err instanceof ClientInputError) return json(400, { error: err.message })
    console.error('[add-client] Error:', err.message)
    return json(500, { error: err.message })
  }
}

export const handler = withAuth(rawHandler)
