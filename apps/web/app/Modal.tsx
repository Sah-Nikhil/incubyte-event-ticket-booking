import { Dialog } from 'radix-ui'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './button'

export function Modal({title, close, children, busy}: {
  title: string, close: () => void, children: ReactNode, busy?: boolean
}) {
  return <Dialog.Root open onOpenChange={open => { if (!busy && !open) close() }}>
    <Dialog.Portal>
      <Dialog.Overlay className="overlay" />
      <Dialog.Content className="paper modal" aria-describedby={undefined}>
        <div className="flex items-center justify-between gap-3 mb-5">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Close asChild>
            <Button disabled={busy} size="sm" variant="ghost" aria-label="Close"><X /></Button>
          </Dialog.Close>
        </div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
