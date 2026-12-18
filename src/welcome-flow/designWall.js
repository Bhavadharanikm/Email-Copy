/**
 * The design wall (Pooja, 18 December 2026): the December 2026 welcome designs reach only
 *   - clients added to the welcome flow from 19 December 2026 on, and
 *   - past clients Pooja names here.
 * Every other client stays on today's live welcome code (src/welcome-flow/classic), so its
 * emails look, generate and save exactly as they did, even when someone opens or regenerates
 * them, until Pooja adds it to the list below. Nothing about this lives in the database.
 */
export const NEW_DESIGN_CLIENTS = [
  'HiddenGem Test',       // the test client
  'Treetop Hideaways',    // Kristal's, opened up 18 Dec 2026
  'Saguaro Point',        // Ananya's, opened up 18 Dec 2026
]
export const NEW_DESIGNS_FROM = '2026-12-19T05:00:00Z'   // midnight in Toronto, 19 December 2026

const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()

/** true: the new designs. false (or an unknown client): today's live designs, untouched. */
export function newDesignsFor(client) {
  if (!client) return false
  if (NEW_DESIGN_CLIENTS.some(n => same(n, client.name))) return true
  return !!client.createdAt && new Date(client.createdAt) >= new Date(NEW_DESIGNS_FROM)
}
