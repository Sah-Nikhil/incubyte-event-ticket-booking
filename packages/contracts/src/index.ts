import { z } from 'zod'

export const categories = [
  'Music',
  'Comedy',
  'Theatre',
  'Sports',
  'Conferences',
  'Workshops',
  'Festivals',
  'Art and culture',
  'Other',
] as const
const email = z.string().trim().toLowerCase().max(254).pipe(z.email())
export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1).max(128),
})
export const registerSchema = loginSchema.extend({
  name: z.string().trim().min(1).max(100).optional(),
  password: z.string().min(8).max(128),
})
const amount = z.int().min(0).max(1_000_000_000)
const count = z.int().positive().max(2_147_483_647)
export const createEventSchema = z.strictObject({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(1)
    .max(48)
    .regex(/^[A-Z0-9_-]+$/)
    .optional(),
  name: z.string().trim().min(1).max(160),
  venue: z.string().trim().min(1).max(200),
  category: z.enum(categories),
  startsAt: z.iso.datetime({ offset: true }),
  pricePaise: amount,
  capacity: z.int().min(0).max(2_147_483_647),
  imageUrl: z
    .union([z.literal(''), z.url({ protocol: /^https$/ }).max(2048)])
    .optional(),
  description: z.string().trim().max(3000).optional(),
  dynamicPricing: z.boolean().optional(),
})
export const updateEventSchema = createEventSchema
  .omit({ capacity: true })
  .partial()
  .refine((v) => Object.keys(v).length > 0)
export const bookSchema = z.strictObject({
  tickets: count,
  expectedPricePaise: z.int().nonnegative().optional(),
})
export const addSeatsSchema = z.strictObject({ seats: count })
export const userSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email,
  role: z.enum(['admin', 'user']),
  emailVerified: z.boolean(),
  verificationAvailable: z.boolean().optional(),
})
export const eventSchema = createEventSchema.required().extend({
  id: z.uuid(),
  pricePaise: z.int().nonnegative(),
  basePricePaise: amount,
  seatsAvailable: z.int().nonnegative(),
})
export const bookingSchema = z.object({
  id: z.uuid(),
  event: eventSchema,
  tickets: count,
  totalPaise: z.int().nonnegative(),
  bookedAt: z.iso.datetime({ offset: true }),
  status: z.enum(['confirmed', 'cancelled']),
})
export type User = z.infer<typeof userSchema>
export type Event = z.infer<typeof eventSchema>
export type Booking = z.infer<typeof bookingSchema>
