import * as React from "react"
import { cva } from "class-variance-authority";
import { cn } from "cn"
import { Slot } from "radix-ui"

// Варианты подогнаны под DESIGN.md: default = основная кнопка, outline = обычная, destructive = опасная, ghost = ссылочная.
const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[var(--r-sm)] border text-[16px] leading-[1.45] font-normal whitespace-nowrap focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-primary bg-primary text-primary-foreground enabled:hover:border-muted-foreground enabled:hover:bg-muted-foreground",
        destructive:
          "border-destructive bg-[var(--c-surface)] text-destructive enabled:hover:bg-[var(--c-danger-bg)]",
        outline:
          "border-input bg-[var(--c-surface)] text-foreground enabled:hover:bg-secondary",
        ghost:
          "border-0 bg-transparent text-muted-foreground enabled:hover:text-destructive",
      },
      size: {
        default: "px-3 py-2",
        link: "px-2 py-1 text-[14px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
