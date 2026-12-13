import type { ComponentProps } from 'react'
import { Slot } from 'radix-ui'
import { cva, type VariantProps } from 'class-variance-authority'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

// Adapted from shadcn/ui's button registry for Turnstile.
const variants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base font-bold transition disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-5',
  {
    variants: {
      variant: {
        default: 'bg-ink text-white hover:bg-purple-900',
        lime: 'bg-lime text-ink hover:bg-white',
        outline: 'border border-current hover:bg-white/60',
        ghost: 'hover:bg-black/5',
        destructive: 'bg-red-800 text-white hover:bg-red-900',
      },
      size: { default: 'min-h-12 px-6', sm: 'min-h-11 px-4 text-sm', lg: 'min-h-16 px-8 text-lg' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

type Props = ComponentProps<'button'> & VariantProps<typeof variants> & { asChild?: boolean }

export function Button({ className, variant, size, asChild, ...props }: Props) {
  const Comp = asChild ? Slot.Root : 'button'
  return <Comp data-slot="button" className={twMerge(clsx(variants({ variant, size }), className))} {...props} />
}
