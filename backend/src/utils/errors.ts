import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'

// thrown by services when a row doesn't exist, routes catch it and return a 404
export class NotFoundError extends Error {
    constructor(message: string) {
        super(message)
        this.name = 'NotFoundError'
    }
}

// thrown by services when a write would duplicate something that must be unique, routes return a 409
export class ConflictError extends Error {
    constructor(message: string) {
        super(message)
        this.name = 'ConflictError'
    }
}

// thrown by services when the input can't be used (bad url, unavailable video), routes return a 400
export class BadRequestError extends Error {
    constructor(message: string) {
        super(message)
        this.name = 'BadRequestError'
    }
}

// fastify error handler so every error response is { error: message }
// services throw the classes above and this maps them to a status code, so routes don't need try/catch
export function errorHandler(err: FastifyError | Error, request: FastifyRequest, reply: FastifyReply) {
    if (err instanceof NotFoundError) {
        return reply.code(404).send({ error: err.message })
    }
    if (err instanceof BadRequestError) {
        return reply.code(400).send({ error: err.message })
    }
    if (err instanceof ConflictError) {
        return reply.code(409).send({ error: err.message })
    }

    // fastify's own errors (bad json, wrong content-type) carry a 4xx statusCode, anything else is a 500
    const statusCode = 'statusCode' in err && typeof err.statusCode === 'number' ? err.statusCode : 500
    if (statusCode >= 500) {
        request.log.error(err)
    }
    return reply.code(statusCode).send({ error: err.message })
}
