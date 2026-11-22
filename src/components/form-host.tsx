import type { ReactNode } from 'react'
import { DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useFormHost } from '@/lib/form-host'

export function FormTitle({ className, children }: { className?: string; children: ReactNode }) {
  return useFormHost() === 'dialog' ? (
    <DialogTitle className={className}>{children}</DialogTitle>
  ) : (
    <h2 className={className}>{children}</h2>
  )
}

export function FormDescription({ children }: { children: ReactNode }) {
  return useFormHost() === 'dialog' ? (
    <DialogDescription>{children}</DialogDescription>
  ) : (
    <p className="text-sm text-muted-foreground">{children}</p>
  )
}
