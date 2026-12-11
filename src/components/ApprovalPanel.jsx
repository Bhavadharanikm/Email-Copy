/**
 * ApprovalPanel
 * Step 5: the team checks the summary and pushes the email to GHL.
 * On approval it triggers: GHL push + Google Chat notification.
 */
import { useState } from 'react'
import { useCampaignStore } from '../store/campaignStore'
import { pushHtmlToGHL, notifyChat, logToSheets } from '../lib/api'
import { IconCheck, IconExternalLink, IconLoader2 } from '@tabler/icons-react'
import { useWeeklySave } from '../hooks/useWeeklySave'
import CopyButton from './CopyButton'
import OutlookWarning from './OutlookWarning'

export default function ApprovalPanel() {
  const [loading, setLoading] = useState(false)
  const [done, setDone]       = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [chatOk, setChatOk]   = useState(true)
  const { save } = useWeeklySave()

  const {
    selectedClient, generatedCopy, selectedImages, renderedHtml,
    templateId, locationId, templateUrl, folderUrl, folderId, templateLabel, setApproval, setGhlPushResult, setError,
  } = useCampaignStore((s) => ({
    selectedClient:   s.selectedClient,
    generatedCopy:    s.generatedCopy,
    selectedImages:   s.selectedImages,
    renderedHtml:     s.renderedHtml,
    templateId:       s.templateId,
    locationId:       s.locationId,
    templateUrl:      s.templateUrl,
    folderUrl:        s.folderUrl,
    folderId:         s.folderId,
    templateLabel:    s.templateLabel,
    setApproval:      s.setApproval,
    setGhlPushResult: s.setGhlPushResult,
    setError:         s.setError,
  }))

  async function handleApprove() {
    setLoading(true)
    setApproval('approved', '')
    try {
      const ghlResult = await pushHtmlToGHL({ client: selectedClient, renderedHtml, generatedCopy, templateId, locationId, folderId, templateLabel })
      setGhlPushResult(ghlResult)
      setPreviewUrl(folderUrl || templateUrl || ghlResult.previewUrl || '')
      /* What went to GHL is saved too, so it can be found and reopened. A
         failed save does not undo the push; the Save button shows why. */
      await save({ status: 'pushed' })
      try {
        await notifyChat({ clientName: selectedClient.name, previewUrl: ghlResult.previewUrl, approvedBy: 'Team' })
      } catch (chatErr) {
        console.warn('[ApprovalPanel] Chat notification failed (non-fatal):', chatErr.message)
        setChatOk(false)
      }
      setDone(true)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const value = (v) => v || <span className="ap-empty">Not set</span>

  if (done) {
    return (
      <div className="hgm-card ap-stack">
        <div className="ap-result">
          <span className="ap-result-icon ap-result-ok"><IconCheck size={20} stroke={2.5} aria-hidden="true" /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className="ap-result-title">Pushed to GHL</h2>
            <p className="hgm-hint">{chatOk ? 'Google Chat has been notified.' : "The Google Chat message didn't send, so let the team know yourself."}</p>
          </div>
          {previewUrl && (
            <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="hgm-btn hgm-btn-primary">
              Open in GHL <IconExternalLink size={18} stroke={2} aria-hidden="true" />
            </a>
          )}
        </div>
        {/* Subject and preview stay on screen, each with a copy button, for pasting into GHL */}
        <dl className="ap-summary">
          <dt>Subject</dt><dd>{value(generatedCopy?.subjectLine)}</dd><CopyButton text={generatedCopy?.subjectLine} />
          <dt>Preview</dt><dd>{value(generatedCopy?.previewText)}</dd><CopyButton text={generatedCopy?.previewText} />
        </dl>
      </div>
    )
  }

  return (
    <div className="ap-stack">
      <div className="hgm-card">
        <dl className="ap-summary">
          <dt>Client</dt><dd>{value(selectedClient?.name)}</dd><span />
          <dt>Subject</dt><dd>{value(generatedCopy.subjectLine)}</dd><CopyButton text={generatedCopy.subjectLine} />
          <dt>Preview</dt><dd>{value(generatedCopy.previewText)}</dd><CopyButton text={generatedCopy.previewText} />
          <dt>Button</dt><dd>{value(generatedCopy.ctaText)}</dd><span />
        </dl>
      </div>

      <OutlookWarning html={renderedHtml} style={{ marginTop: 0 }} />

      <div className="ap-actions">
        <button type="button" onClick={handleApprove} disabled={loading} className="hgm-btn hgm-btn-primary">
          {loading
            ? <><IconLoader2 size={18} stroke={2} aria-hidden="true" style={{ animation: 'hgm-spin 1s linear infinite' }} /> Pushing to GHL…</>
            : <><IconCheck size={18} stroke={2.5} aria-hidden="true" /> Approve and push to GHL</>}
        </button>
      </div>
    </div>
  )
}
