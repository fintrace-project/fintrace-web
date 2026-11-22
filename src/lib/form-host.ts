import { createContext, useContext } from 'react'
import { formStrip } from '@/lib/form-strip'

// Where the operation and transfer forms are shown. A dialog's title, description and close button need the
// dialog around them, so on a page they are drawn without it.
export type Host = 'dialog' | 'page'

export const FormHost = createContext<Host>('dialog')

export const useFormHost = () => useContext(FormHost)

// On a page the buttons stay in the flow: pinned to the bottom they would sit under the phone's tab bar
export const useFormStrip = () => (useFormHost() === 'dialog' ? formStrip : 'pt-1')
