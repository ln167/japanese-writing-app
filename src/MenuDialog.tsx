import { useEffect, useRef, type ReactNode } from 'react'

export function MenuDialog({ title, onClose, onBack, children }: {
  title: string
  onClose: () => void
  onBack?: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  function dismiss() {
    dialog.current?.close()
    onClose()
  }

  return <dialog ref={dialog} className="overlay-card" aria-label={title} onCancel={(event) => {
    event.preventDefault()
    dismiss()
  }}>
    <div className="stack">
      <h2>{title}</h2>
      {children}
      <div className="controls between">
        {onBack && <button type="button" onClick={onBack}>Back</button>}
        <button type="button" onClick={dismiss}>Done</button>
      </div>
    </div>
  </dialog>
}
