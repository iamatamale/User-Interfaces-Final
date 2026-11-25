// routes for songs, the actual work is done in song-service
// to add another route, just create another fastify.x function within
// the exported function
// errors thrown by the service (NotFoundError, BadRequestError) are turned into responses by the error handler in server.ts
import type { FastifyInstance } from 'fastify'
import type { UpdateSongDto } from './song-types.ts'
import { downloadSong,
        findOne,
        findAll,
        updateSong,
        deleteSong,
    } from './song-service.ts'

interface DownloadVideoBodyProps {
    video_url?: string
}

export function songRoutes(fastify : FastifyInstance){
    //api url is http://localhost:3001/api/songs/download (POST with { video_url } in the body)
    fastify.post<{
        Body: DownloadVideoBodyProps
    }>('/songs/download', async(request,reply) => {
        //get the variable from the request body
        const { video_url } = request.body ?? {}

        // no url entered into input box
        if (!video_url) {
            return reply.code(400).send({ error: 'video_url is required' })
        }

        // bad url or a video yt-dlp can't download throws a BadRequestError -> 400
        return downloadSong(video_url)
    })

    fastify.get<{
        Params:
            {id: string}
    }>
    ('/songs/:id', async(request, reply) =>{
        const id = Number(request.params.id)

        if (Number.isNaN(id)) {
            return reply.code(400).send({ error: "Invalid song id" })
        }

        return findOne(id)
    })

    fastify.get
    ('/songs/all', async(request, reply) => {
        return findAll()
    })

    fastify.patch<{
        Params:
            {id: string}
        Body: UpdateSongDto
    }>
    ('/songs/:id', async(request, reply) => {
        const id = Number(request.params.id)

        if (Number.isNaN(id)) {
            return reply.code(400).send({ error: "Invalid song id" })
        }

        // only allow the fields that can be updated, and they have to be non-empty strings
        const { songTitle, author } = request.body ?? ({} as UpdateSongDto)
        const isValid = (value: unknown) => value === undefined || (typeof value === 'string' && value.trim() !== '')

        if ((songTitle === undefined && author === undefined) || !isValid(songTitle) || !isValid(author)) {
            return reply.code(400).send({ error: "Provide a non-empty songTitle and/or author" })
        }

        return updateSong(id, { songTitle, author })
    })

    fastify.delete<{
        Params:
            {id: string}
    }>
    ('/songs/:id', async(request, reply) => {
        const id = Number(request.params.id)

        if (Number.isNaN(id)) {
            return reply.code(400).send({ error: "Invalid song id" })
        }

        deleteSong(id)
        return { success: true }
    })
}
