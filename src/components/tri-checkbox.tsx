import { useEffect, useRef } from 'react'
import type { Ticked } from '@/core/ticks'

// A native checkbox in the colour around it; `some` is its third, half-ticked state
export function TriCheckbox({
  ticked,
  onChange,
  label,
}: {
  ticked: Ticked
  onChange: (on: boolean) => void
  label?: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = ticked === 'some'
  }, [ticked])
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={ticked === 'all'}
      onChange={(event) => onChange(event.target.checked)}
      className="size-5 shrink-0 accent-(--ws)"
    />
  )
}
