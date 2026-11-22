import * as React from "react"
import { cn } from "cn"
import { Label as LabelPrimitive } from "radix-ui"

// Подпись поля (label-md из DESIGN.md): 14px, полужирная, приглушённая. Оборачивает подпись и поле, как раньше.
function Label({
  className,
  ...props
}) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "flex flex-col gap-1 text-[14px] leading-[1.45] font-semibold text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

export { Label }
