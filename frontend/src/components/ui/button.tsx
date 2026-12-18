import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva("sessio-button", {
  variants: {
    variant: {
      default: "sessio-button-primary",
      destructive: "sessio-button-danger",
      outline: "sessio-button-outline",
      secondary: "sessio-button-neutral",
      ghost: "sessio-button-ghost",
      link: "sessio-button-link",
    },
    size: {
      default: "",
      sm: "sessio-button-sm",
      lg: "sessio-button-lg",
      icon: "sessio-button-icon",
      "icon-sm": "sessio-button-icon-sm",
      "icon-lg": "sessio-button-icon",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
})

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
