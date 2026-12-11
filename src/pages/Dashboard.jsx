/**
 * Home — the launchpad (design option A, Dec 2026).
 *
 * Four doors into the studio, then the latest saved weekly emails so work can
 * be picked up again in one click. HGM design system: neutral canvas, white
 * cards with a hairline border, brand blue only on icons and links.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconMail, IconRoute, IconRepeat, IconFolder, IconArrowRight } from '@tabler/icons-react'
import { useCampaignStore } from '../store/campaignStore'
import { useAuth } from '../context/AuthContext'
import { weeklyEmails } from '../lib/api'

const startOfWeek = () => {
  const d = new Date(); const day = (d.getDay() + 6) % 7   // Monday
  d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - day); return d
}

const ago = (iso) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 60) return `${Math.max(mins, 1)}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.round(hrs / 24)
  return days < 7 ? `${days}d ago` : new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function DoorCard({ Icon, title, desc, meta, onClick }) {
  return (
    <button type="button" onClick={onClick} className="hgm-door">
      <span className="hgm-door-icon"><Icon size={20} stroke={2} aria-hidden="true" /></span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1 }}>
        <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--hgm-text)' }}>{title}</span>
        <span style={{ fontSize: 14, color: 'var(--hgm-text-3)', lineHeight: '20px' }}>{desc}</span>
        {meta && <span style={{ fontSize: 13, color: 'var(--hgm-text-4)', marginTop: 4 }}>{meta}</span>}
      </span>
      <IconArrowRight size={18} stroke={2} className="hgm-door-arrow" aria-hidden="true" />
    </button>
  )
}

export default function Dashboard() {
  const navigate      = useNavigate()
  const resetCampaign = useCampaignStore((s) => s.resetCampaign)
  const { user }      = useAuth()
  const [recent, setRecent] = useState(null)   // null while loading

  useEffect(() => {
    let gone = false
    weeklyEmails('').then(({ emails }) => { if (!gone) setRecent(emails || []) }).catch(() => { if (!gone) setRecent([]) })
    return () => { gone = true }
  }, [])

  const firstName = String(user?.name || '').split(/\s+/)[0]
  const weekStart = startOfWeek()
  const thisWeek  = (recent || []).filter(e => new Date(e.createdAt) >= weekStart).length

  function startWeekly() {
    resetCampaign()
    navigate('/campaign/new')
  }

  return (
    <div style={{ maxWidth: 1040, margin: '0 auto', padding: '40px 32px 64px' }}>
      <h1 style={{ fontSize: 30, lineHeight: '38px', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--hgm-text)', margin: 0 }}>
        {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
      </h1>
      <p style={{ fontSize: 16, color: 'var(--hgm-text-3)', margin: '6px 0 28px' }}>
        Start a new email or pick up where you left off.
      </p>

      <div className="hgm-doors">
        <DoorCard Icon={IconMail} title="Weekly email" desc="Write, design and push one email to GHL."
          meta={recent ? `${thisWeek} saved this week` : ' '} onClick={startWeekly} />
        <DoorCard Icon={IconRoute} title="Welcome flow" desc="The nine-email series for a new client."
          onClick={() => navigate('/welcome-flow')} />
        <DoorCard Icon={IconRepeat} title="Repeat booking" desc="Three emails that bring past guests back."
          onClick={() => navigate('/repeat-booking')} />
        <DoorCard Icon={IconFolder} title="Saved emails" desc="Find any weekly email by code, client or subject."
          onClick={() => navigate('/campaign/saved')} />
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: '40px 0 12px' }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--hgm-text)', margin: 0 }}>Recent weekly emails</h2>
        <button type="button" className="hgm-link" onClick={() => navigate('/campaign/saved')}>View all</button>
      </div>

      <div style={{ background: 'var(--hgm-surface)', border: '1px solid var(--hgm-border)', borderRadius: 12, boxShadow: 'var(--hgm-shadow-xs)', overflow: 'hidden' }}>
        {recent === null && <div style={{ padding: '16px 20px', fontSize: 14, color: 'var(--hgm-text-4)' }}>Loading…</div>}
        {recent && !recent.length && <div style={{ padding: '16px 20px', fontSize: 14, color: 'var(--hgm-text-3)' }}>Saved weekly emails show up here.</div>}
        {(recent || []).slice(0, 6).map((e, i) => (
          <button key={e.id} type="button" className="hgm-row" style={{ borderTop: i ? '1px solid var(--hgm-border)' : 'none' }}
            onClick={() => navigate(`/campaign/saved/${e.code}`)}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, flex: 1, textAlign: 'left' }}>
              <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--hgm-text)' }}>
                {e.clientName}{e.templateLabel ? <span style={{ color: 'var(--hgm-text-4)', fontWeight: 400 }}> · {String(e.templateLabel).replace(/^✅\s*/, '')}</span> : null}
              </span>
              <span style={{ fontSize: 13, color: 'var(--hgm-text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.subjectLine || 'No subject yet'}</span>
            </span>
            <span className={e.status === 'pushed' ? 'hgm-badge hgm-badge-success' : 'hgm-badge'}>{e.status === 'pushed' ? 'Pushed' : 'Draft'}</span>
            <span style={{ fontFamily: "'Roboto Mono', ui-monospace, monospace", fontSize: 12, color: 'var(--hgm-text-4)', width: 64, textAlign: 'right' }}>{e.code}</span>
            <span style={{ fontSize: 13, color: 'var(--hgm-text-4)', width: 72, textAlign: 'right' }}>{ago(e.updatedAt)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
