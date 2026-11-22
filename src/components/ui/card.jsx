import * as React from "react"
import { cn } from "cn"
import { Slot } from "radix-ui"

// Карточка-блок со стеклом (DESIGN.md: «Блок»). Заливка и размытие берутся из переменных стекла.
function Card({
  className,
  asChild = false,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "div"
  return (
    <Comp
      data-slot="card"
      className={cn(
        "glass flex flex-col rounded-[var(--r-lg)] border border-[var(--glass-edge)] bg-card text-card-foreground shadow-[var(--shadow-1)]",
        className
      )}
      {...props}
    />
  )
}

export { Card }
