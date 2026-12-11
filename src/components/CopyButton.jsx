/**
 * CopyButton — copies one line of text (a subject line, a preview line) to
 * the clipboard, and says "Copied" for a moment. Used on the approve screens
 * of the weekly, welcome-flow and repeat-booking pipelines.
 */
import { useState } from 'react'
import { IconCopy, IconCheck } from '@tabler/icons-react'

export default function CopyButton({ text }) {
  const [state, setState] = useState('idle')   // idle | copied | failed
  async function copy() {
    try {
      await navigator.clipboard.writeText(text || '')
      setState('copied')
    } catch {
      setState('failed')
    }
    setTimeout(() => setState('idle'), 1600)
  }
  return (
    <button type="button" onClick={copy} disabled={!text} title={text ? 'Copy to clipboard' : 'Nothing to copy'}
      className={`hgm-copy${state === 'copied' ? ' hgm-copy-done' : ''}${state === 'failed' ? ' hgm-copy-failed' : ''}`}>
      {state === 'copied' ? <IconCheck size={14} stroke={2.5} aria-hidden="true" /> : <IconCopy size={14} stroke={2} aria-hidden="true" />}
      {state === 'copied' ? 'Copied' : state === 'failed' ? 'Select and copy' : 'Copy'}
    </button>
  )
}
