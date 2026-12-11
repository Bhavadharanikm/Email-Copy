/**
 * NewCampaign — simplified wizard
 * Steps: 1 Prompt → 2 Copy → 3 Images → 4 Preview → 5 Approve
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCampaignStore } from '../store/campaignStore'
import { useCopyGeneration } from '../hooks/useCopyGeneration'
import { useWeeklySave } from '../hooks/useWeeklySave'
import { logToSheets } from '../lib/api'

import { IconDeviceFloppy, IconSearch, IconCheck, IconArrowLeft, IconArrowRight } from '@tabler/icons-react'
import PromptForm      from '../components/PromptForm'
import CopyEditor      from '../components/CopyEditor'
import ImagePicker     from '../components/ImagePicker'
import TemplatePreview from '../components/TemplatePreview'
import ApprovalPanel   from '../components/ApprovalPanel'
import { useTheme }    from '../context/ThemeContext'

/* ── Weekly email shell (HGM design system) ──────────────────────────────
   One header per step: the title on the left, the step's actions on the
   right. The step bar above already says which step this is. */

/* Save email, beside the Next button. The first save gives the email a code,
   which Saved emails finds it by; the line beside it says when it was saved. */
function SaveButton() {
  const { save, saving, error } = useWeeklySave()
  const { code, savedAt, hasClient } = useCampaignStore((s) => ({
    code: s.weeklyEmailCode, savedAt: s.weeklySavedAt, hasClient: !!s.selectedClient?.name,
  }))
  const when = savedAt ? new Date(savedAt).toLocaleString([], { hour: 'numeric', minute: '2-digit' }) : ''
  return (
    <>
      {(error || code) && <span className="wc-save-note" style={error ? { color: '#B42318' } : undefined}>
        {error ? error : <>Saved as <span className="wc-code">{code}</span> · {when}</>}
      </span>}
      <button onClick={() => save()} disabled={saving || !hasClient}
        title={hasClient ? 'Save this email so it can be found and reopened from Saved emails. Until then it lives in this browser only.' : 'Pick a client first'}
        className="hgm-btn hgm-btn-secondary">
        <IconDeviceFloppy size={18} stroke={2} aria-hidden="true" /> {saving ? 'Saving…' : code ? 'Save changes' : 'Save email'}
      </button>
    </>
  )
}

function StepBar({ steps, current, onPick }) {
  return (
    <ol className="wc-steps" aria-label="Weekly email steps">
      {steps.map((s, i) => {
        const state = s.id < current ? 'done' : s.id === current ? 'current' : 'next'
        return (
          <li key={s.id} className={`wc-step wc-step-${state}`}>
            <button type="button" onClick={() => state === 'done' && onPick(s.id)} disabled={state !== 'done'}
              aria-current={state === 'current' ? 'step' : undefined}>
              <span className="wc-step-dot">{state === 'done' ? <IconCheck size={13} stroke={3} aria-hidden="true" /> : s.id}</span>
              <span className="wc-step-label">{s.label}</span>
            </button>
            {i < steps.length - 1 && <span className="wc-step-line" aria-hidden="true" />}
          </li>
        )
      })}
    </ol>
  )
}

function StepHeader({ title, actions }) {
  return (
    <div className="wc-header">
      <h1 className="wc-title">{title}</h1>
      {actions && <div className="wc-actions">{actions}</div>}
    </div>
  )
}

const STEPS = [
  { id: 1, label: 'Brief'   },
  { id: 2, label: 'Copy'    },
  { id: 3, label: 'Images'  },
  { id: 4, label: 'Preview' },
  { id: 5, label: 'Approve' },
]

export default function NewCampaign() {
  const navigate = useNavigate()
  const { generate } = useCopyGeneration()
  const { theme } = useTheme()
  const dark = theme === 'dark'

  const { currentStep, setStep, selectedClient, generatedCopy, prompt, error } = useCampaignStore((s) => ({
    currentStep:    s.currentStep,
    setStep:        s.setStep,
    selectedClient: s.selectedClient,
    generatedCopy:  s.generatedCopy,
    prompt:         s.prompt,
    error:          s.error,
  }))

  async function handlePickImages() {
    try {
      await logToSheets({ client: selectedClient, generatedCopy, variationLabel: 'Variation - Selected' })
    } catch (e) {
      console.warn('[NewCampaign] Sheet log failed (non-fatal):', e.message)
    }
    setStep(3)
  }

  async function handleGenerate() {
    await generate({ client: selectedClient, prompt })
  }

  const [showApproveModal, setShowApproveModal] = useState(false)
  const [pulseGenBtn, setPulseGenBtn] = useState(false)

  function handleApprovClick() {
    setShowApproveModal(true)
  }

  function handleApproveYes() {
    setShowApproveModal(false)
    setStep(5)
  }

  function handleApproveNo() {
    setShowApproveModal(false)
    setPulseGenBtn(true)
    setTimeout(() => setPulseGenBtn(false), 1800)
  }

  const isWideStep = currentStep === 2 || currentStep === 3 || currentStep === 4

  return (
    <div style={{ width: '100%' }}>

      <div className="wc-page" style={{ maxWidth: isWideStep ? 1440 : 880 }}>
        <StepBar steps={STEPS} current={currentStep} onPick={setStep} />

        {currentStep === 1 && <StepHeader title="Campaign brief"
          actions={<button onClick={() => navigate('/campaign/saved')} className="hgm-btn hgm-btn-secondary"><IconSearch size={18} stroke={2} aria-hidden="true" /> Open a saved email</button>} />}
        {currentStep === 2 && <StepHeader title="Generated copy"
          actions={<><button onClick={() => setStep(1)} className="hgm-btn hgm-btn-secondary"><IconArrowLeft size={18} stroke={2} aria-hidden="true" /> Back</button><SaveButton /><button onClick={handlePickImages} className="hgm-btn hgm-btn-primary">Next: pick images <IconArrowRight size={18} stroke={2} aria-hidden="true" /></button></>} />}
        {currentStep === 3 && <StepHeader title="Pick images"
          actions={<><button onClick={() => setStep(2)} className="hgm-btn hgm-btn-secondary"><IconArrowLeft size={18} stroke={2} aria-hidden="true" /> Back</button><SaveButton /><button onClick={() => setStep(4)} className="hgm-btn hgm-btn-primary">Next: preview <IconArrowRight size={18} stroke={2} aria-hidden="true" /></button></>} />}
        {currentStep === 4 && <StepHeader title="Live preview"
          actions={<><button onClick={() => setStep(3)} className="hgm-btn hgm-btn-secondary"><IconArrowLeft size={18} stroke={2} aria-hidden="true" /> Back</button><SaveButton /><button onClick={handleApprovClick} className="hgm-btn hgm-btn-primary">Next: approve <IconArrowRight size={18} stroke={2} aria-hidden="true" /></button></>} />}
        {currentStep === 5 && <StepHeader title="Approve and publish"
          actions={<><button onClick={() => setStep(4)} className="hgm-btn hgm-btn-secondary"><IconArrowLeft size={18} stroke={2} aria-hidden="true" /> Back</button><SaveButton /></>} />}

        {error && <div className="wc-alert" role="alert">{error}</div>}

        {currentStep === 1 && <div className="hgm-card"><PromptForm onGenerate={handleGenerate} /></div>}
        {currentStep === 2 && <CopyEditor />}
        {currentStep === 3 && <ImagePicker />}
        {currentStep === 4 && <TemplatePreview pulseGenBtn={pulseGenBtn} />}
        {currentStep === 5 && <ApprovalPanel />}
      </div>

      {/* ── Did you generate images? confirmation modal ── */}
      {showApproveModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(10,13,18,0.7)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
          onClick={() => setShowApproveModal(false)}
        >
          <div onClick={e => e.stopPropagation()} style={{
            background: dark ? '#1e1e1e' : '#fff',
            border: `1px solid ${dark ? 'rgba(255,255,255,0.1)' : '#e5e7eb'}`,
            borderRadius: 16,
            padding: '28px 24px 24px',
            width: 340,
            boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
            fontFamily: 'Inter, system-ui, sans-serif',
            textAlign: 'center',
          }}>
            {/* Icon */}
            <div style={{
              width: 52, height: 52, borderRadius: '50%', margin: '0 auto 16px',
              background: dark ? 'rgba(59,130,246,0.15)' : '#eff6ff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={dark ? '#60a5fa' : '#3b82f6'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            </div>
            <div style={{ fontSize: 17, fontWeight: 700, color: dark ? '#f3f4f6' : '#111827', marginBottom: 8 }}>
              Did you generate the images?
            </div>
            <div style={{ fontSize: 13, color: dark ? '#9ca3af' : '#6b7280', marginBottom: 24, lineHeight: 1.5 }}>
              Make sure you hit <strong style={{ color: dark ? '#f3f4f6' : '#374151' }}>Generate Images</strong> before approving so your email looks its best.
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={handleApproveNo} style={{
                flex: 1, padding: '10px 0', borderRadius: 10, fontSize: 13, fontWeight: 600,
                cursor: 'pointer',
                border: `1.5px solid ${dark ? 'rgba(255,255,255,0.12)' : '#e5e7eb'}`,
                background: dark ? 'rgba(255,255,255,0.05)' : '#f9fafb',
                color: dark ? '#d1d5db' : '#374151',
              }}>
                No, go back
              </button>
              <button onClick={handleApproveYes} style={{
                flex: 1, padding: '10px 0', borderRadius: 10, fontSize: 13, fontWeight: 600,
                cursor: 'pointer', border: 'none',
                background: 'var(--hgm-brand)',
                color: '#fff',
              }}>
                Yes, approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
