import * as React from "react"
import { cva } from "class-variance-authority";
import { cn } from "cn"

// Красная полоса сбоя и предупреждения (DESIGN.md: «Красная полоса сбоя»).
const alertVariants = cva(
  "relative flex w-full items-center justify-between gap-3 rounded-[var(--r-md)] border p-3 text-[16px] leading-[1.45]",
  {
    variants: {
      variant: {
        default: "border-border bg-card text-card-foreground",
        destructive: "border-destructive bg-[var(--c-danger-bg)] text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Alert({
  className,
  variant,
  ...props
}) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Alert }
