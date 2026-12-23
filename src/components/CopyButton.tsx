import { Check, Copy, X } from 'lucide-react'
import { useEffect, useState } from 'react'

type Result = 'idle' | 'copied' | 'failed'

interface Props {
  text: string
  label: string
  /** Показывать подпись рядом с иконкой. Без неё подпись доступна скринридеру и во всплывающей подсказке. */
  showLabel?: boolean
}

export function CopyButton({ text, label, showLabel = false }: Props) {
  const [result, setResult] = useState<Result>('idle')

  useEffect(() => {
    if (result === 'idle') return
    const timer = setTimeout(() => setResult('idle'), 2000)
    return () => clearTimeout(timer)
  }, [result])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setResult('copied')
    } catch {
      setResult('failed')
    }
  }

  const Icon = result === 'copied' ? Check : result === 'failed' ? X : Copy
  const message = result === 'copied' ? 'Скопировано' : result === 'failed' ? 'Не удалось скопировать' : ''

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={copy}
        title={label}
        aria-label={showLabel ? undefined : label}
        className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-md px-2 text-accent transition-colors hover:bg-accent-soft active:bg-line"
      >
        <Icon aria-hidden size={18} />
        {showLabel && label}
      </button>
      <span role="status" className="text-sm text-muted">
        {message}
      </span>
    </span>
  )
}
