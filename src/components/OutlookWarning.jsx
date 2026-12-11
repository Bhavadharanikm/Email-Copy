/**
 * OutlookWarning — lists Windows Outlook hazards found in the final HTML, on
 * every approve page. Shows nothing when the HTML is clean.
 */
import { useMemo } from 'react'
import { IconAlertTriangle } from '@tabler/icons-react'
import { outlookIssues } from '../lib/outlookCheck'

export default function OutlookWarning({ html, style }) {
  const issues = useMemo(() => outlookIssues(html), [html])
  if (!issues.length) return null
  return (
    <div className="hgm-notice hgm-notice-error" role="status" style={{ marginTop: 14, ...style }}>
      <IconAlertTriangle size={20} stroke={2} aria-hidden="true" style={{ flex: 'none', marginTop: 1 }} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600 }}>{issues.length} Outlook problem{issues.length > 1 ? 's' : ''}</div>
        <ul style={{ margin: '4px 0 0', paddingLeft: 18, listStyle: 'disc' }}>
          {issues.map((t) => <li key={t}>{t}</li>)}
        </ul>
        <div style={{ marginTop: 6, opacity: 0.85 }}>You can still push. This is how Outlook on Windows would show it.</div>
      </div>
    </div>
  )
}
