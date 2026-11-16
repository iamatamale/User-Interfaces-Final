// routes for playlists, the actual work is done in playlist-service
// errors thrown by the service (NotFoundError, ConflictError) are turned into responses by the error handler in server.ts
import type { FastifyInstance } from "fastify";
import type { NewPlaylist, UpdatePlaylistDto } from "./playlist-types.ts";
import {
    findOne,
    findAll,
    getSongs,
    createPlaylist,
    updatePlaylist,
    deletePlaylist,
    addPlaylistSong,
    deletePlaylistSong
} from "./playlist-service.ts";

// fields that are sent have to be non-empty strings
const isNonEmptyString = (value: unknown) => typeof value === 'string' && value.trim() !== ''

// thumbnail can be left out, null (no thumbnail) or a string
const isOptionalThumbnail = (value: unknown) => value === undefined || value === null || typeof value === 'string'

// an empty string means no thumbnail, so store it as null
const normalizeThumbnail = (value: string | null | undefined) => value === '' ? null : value

export function playlistRoutes(fastify : FastifyInstance){
    fastify.get
    ('/playlists/all', async(request, reply) => {
        return findAll()
    })

    fastify.get<{
        Params:
            {id: string}
    }>
    ('/playlists/:id', async(request, reply) =>{
        const id = Number(request.params.id)

        if (Number.isNaN(id)) {
            return reply.code(400).send({ error: "Invalid playlist id" })
        }

        return findOne(id)
    })

    fastify.get<{
        Params:
            {id: string}
    }>
    ('/playlists/:id/songs', async(request, reply) => {
        const id = Number(request.params.id)

        if (Number.isNaN(id)) {
            return reply.code(400).send({ error: "Invalid playlist id" })
        }

        return getSongs(id)
    })

    fastify.post<{
        Body: NewPlaylist
    }>
    ('/playlists', async(request, reply) =>{
        // playlist info in body, ex: { "playlistTitle": "Gym" } or { "playlistTitle": "Gym", "thumbnailUrl": "/media/..." }
        const { playlistTitle, thumbnailUrl } = request.body ?? ({} as NewPlaylist)

        if (!isNonEmptyString(playlistTitle)) {
            return reply.code(400).send({ error: "playlistTitle is required" })
        }
        // thumbnail is optional
        if (!isOptionalThumbnail(thumbnailUrl)) {
            return reply.code(400).send({ error: "thumbnailUrl must be a string or null" })
        }

        return reply.code(201).send(createPlaylist({ playlistTitle, thumbnailUrl: normalizeThumbnail(thumbnailUrl) }))
    })

    fastify.patch<{
        Params:
            {id: string}
        Body: UpdatePlaylistDto
    }>
    ('/playlists/:id', async(request, reply) => {
        const id = Number(request.params.id)

        if (Number.isNaN(id)) {
            return reply.code(400).send({ error: "Invalid playlist id" })
        }

        // only the fields that are sent get updated
        const { playlistTitle, thumbnailUrl } = request.body ?? ({} as UpdatePlaylistDto)

        if (playlistTitle === undefined && thumbnailUrl === undefined) {
            return reply.code(400).send({ error: "Provide a playlistTitle and/or thumbnailUrl" })
        }
        if (playlistTitle !== undefined && !isNonEmptyString(playlistTitle)) {
            return reply.code(400).send({ error: "playlistTitle must be a non-empty string" })
        }
        if (!isOptionalThumbnail(thumbnailUrl)) {
            return reply.code(400).send({ error: "thumbnailUrl must be a string or null" })
        }

        return updatePlaylist(id, { playlistTitle, thumbnailUrl: normalizeThumbnail(thumbnailUrl) })
    })

    fastify.delete<{
        Params:
            {id: string}
    }>
    ('/playlists/:id', async(request, reply) => {
        const id = Number(request.params.id)

        if (Number.isNaN(id)) {
            return reply.code(400).send({ error: "Invalid playlist id" })
        }

        deletePlaylist(id)
        return { success: true }
    })

    fastify.post<{
        Params:
            {id: string};
            Body: {songId: number}
    }>
    ('/playlists/:id/songs', async(request, reply) => {
        // songId comes from the json body, ex: { "songId": 3 }
        const id = Number(request.params.id)
        const songId = Number(request.body?.songId)

        if (Number.isNaN(id)) {
            return reply.code(400).send({ error: "Invalid playlist id" })
        }
        if (Number.isNaN(songId)) {
            return reply.code(400).send({ error: "Invalid song id" })
        }

        return reply.code(201).send(addPlaylistSong(id, songId))
    })

    fastify.delete<{Params: {id: string; songId: string}}>
    ('/playlists/:id/songs/:songId', async(request, reply) => {
        const id = Number(request.params.id)
        const songId = Number(request.params.songId)

        if (Number.isNaN(id)) {
            return reply.code(400).send({ error: "Invalid playlist id" })
        }
        if (Number.isNaN(songId)) {
            return reply.code(400).send({ error: "Invalid song id" })
        }

        deletePlaylistSong(id, songId)
        return { success: true }
    })
}
