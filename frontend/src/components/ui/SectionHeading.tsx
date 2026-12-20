import type { ReactNode } from 'react'

interface SectionHeadingProps {
  title: string
  description?: string
  action?: ReactNode
  eyebrow?: string
}

export function SectionHeading({
  title,
  description,
  action,
  eyebrow,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="kicker mb-1">{eyebrow}</p>}
        <h2 className="text-sm font-semibold tracking-wide text-mist-200">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs text-mist-500">{description}</p>
        )}
      </div>
      {action}
    </div>
  )
}
