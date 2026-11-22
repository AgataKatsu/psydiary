"use client";
import * as React from "react"
import { cn } from "cn"
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui"

// Группа-«таблетка» из взаимоисключающих кнопок (DESIGN.md: «Переключатель темы»).
function ToggleGroup({
  className,
  ...props
}) {
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      className={cn(
        "inline-flex w-fit items-center overflow-hidden rounded-full border border-input bg-[var(--c-surface)]",
        className
      )}
      {...props}
    />
  )
}

function ToggleGroupItem({
  className,
  ...props
}) {
  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      className={cn(
        "cursor-pointer border-0 bg-transparent px-3 py-1.5 text-[14px] leading-[1.45] text-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-3 focus-visible:outline-ring data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary",
        className
      )}
      {...props}
    />
  )
}

export { ToggleGroup, ToggleGroupItem }
