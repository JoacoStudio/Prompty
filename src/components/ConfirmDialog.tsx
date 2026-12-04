import { ActionButton } from './ActionButton'
import { Modal } from './Modal'

type ConfirmDialogProps = {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      width="max-w-md"
      footer={
        <>
          <ActionButton autoFocus onClick={onCancel}>
            Cancel
          </ActionButton>
          <ActionButton tone="danger" onClick={onConfirm}>
            {confirmLabel}
          </ActionButton>
        </>
      }
    >
      <p className="text-xs font-light leading-relaxed text-stone-300">{message}</p>
    </Modal>
  )
}
