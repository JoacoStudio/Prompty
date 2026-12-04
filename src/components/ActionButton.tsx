import type { ButtonHTMLAttributes } from 'react'

type ActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: 'default' | 'danger' | 'solid'
}

const baseClass =
  'inline-flex h-7 shrink-0 items-center justify-center gap-2 border px-3 text-[10px] uppercase leading-none tracking-[0.08em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40'

const toneClasses = {
  default: 'border-stone-700 text-stone-300 hover:border-accent hover:text-accent',
  danger: 'border-stone-700 text-stone-400 hover:border-red-500 hover:text-red-400',
  solid: 'border-accent bg-accent text-black hover:border-accent/80 hover:bg-accent/80',
}

export function ActionButton({
  tone = 'default',
  className = '',
  type = 'button',
  ...props
}: ActionButtonProps) {
  return (
    <button type={type} className={`${baseClass} ${toneClasses[tone]} ${className}`} {...props} />
  )
}
