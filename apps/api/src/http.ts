import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'

export class Problem extends Error {
  constructor(public status: number, public code: string, message: string, public pricePaise?: number) {
    super(message)
  }
}

export const errors: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof Problem) {
    res.status(error.status).json({ code: error.code, message: error.message, pricePaise: error.pricePaise })
  } else if (error instanceof ZodError) {
    const issue = error.issues[0]
    res.status(400).json({ code: 'INVALID_INPUT', message: [issue.path.join('.'), issue.message].filter(Boolean).join(': ') })
  } else if (error.constraint === 'events_code_key') {
    res.status(409).json({ code: 'DUPLICATE_CODE', message: 'This event code is already in use.' })
  } else if (error.code === '23505') {
    res.status(409).json({ code: 'EMAIL_TAKEN', message: 'This email address is already registered.' })
  } else if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
    res.status(400).json({ code: 'INVALID_BODY', message: 'Send a valid JSON body up to 32 KB.' })
  } else {
    console.error('Request failed', error.code ?? error.name)
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'The request could not be completed.' })
  }
}
