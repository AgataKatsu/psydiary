import * as React from "react"
import { cn } from "cn"

// Высота: растёт по тексту (field-sizing), не ниже ~двух строк и не выше 40% экрана, дальше прокрутка внутри поля.
function Textarea({
  className,
  ...props
}) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "field-sizing-content block max-h-[40dvh] min-h-[3.2em] w-full resize-y overflow-y-auto rounded-[var(--r-sm)] border border-input bg-[var(--c-surface)] px-3 py-2 text-[16px] leading-[1.45] font-normal text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
