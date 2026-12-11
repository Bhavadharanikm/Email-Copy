/**
 * /campaign/saved/:code — opens a saved weekly email straight from a link
 * (the Admin board puts one on every email it has the studio write), then
 * hands over to the editor on the step the email was saved at. Emails the
 * board started are saved at step 2, Generated Copy.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { useCampaignStore } from '../store/campaignStore'
import { weeklyEmail, fetchClients } from '../lib/api'

export default function OpenSavedEmail() {
  const { code } = useParams()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  useEffect(() => {
    let gone = false
    ;(async () => {
      const s = useCampaignStore.getState()
      const unsaved = s.selectedClient?.name && !s.weeklyEmailId
      if (unsaved && !window.confirm(`The email you're working on for ${s.selectedClient.name} isn't saved. Open ${String(code).toUpperCase()} anyway? The unsaved one will be lost.`)) {
        navigate('/campaign/new', { replace: true }); return
      }
      try {
        const [{ email }, clients] = await Promise.all([weeklyEmail({ code }), fetchClients().catch(() => [])])
        if (gone) return
        /* The saved copy has no GHL key; take the client fresh from the list, as Saved Emails does. */
        const saved  = email.state?.selectedClient || null
        const client = clients.find(c => c.id === saved?.id) || clients.find(c => c.ghl?.locationId && c.ghl.locationId === email.locationId) || saved
        useCampaignStore.getState().loadSavedEmail({ ...email, client })
        navigate('/campaign/new', { replace: true })
      } catch (e) {
        if (!gone) setError(e.message)
      }
    })()
    return () => { gone = true }
  }, [code, navigate])

  return (
    <div style={{ maxWidth: 560, margin: '80px auto', padding: '0 24px', textAlign: 'center', fontFamily: 'Inter, sans-serif' }}>
      {error ? (
        <>
          <p style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Couldn't open {String(code).toUpperCase()}</p>
          <p style={{ fontSize: 14, color: '#6b7280', marginBottom: 20 }}>{error}</p>
          <Link to="/campaign/saved">Go to Saved Emails</Link>
        </>
      ) : (
        <p style={{ fontSize: 15, color: '#6b7280' }}>Opening {String(code).toUpperCase()}…</p>
      )}
    </div>
  )
}
