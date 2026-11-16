// import fastify
import Fastify from 'fastify'
import cors from '@fastify/cors'
import fastifyStatic from '@fastify/static'
import { ensureMediaFolder } from './utils/paths.ts'
import { songRoutes } from './songs/song-routes.ts'
import { playlistRoutes } from './playlists/playlist-routes.ts'
import { initDatabase } from './db/database.ts'
import { errorHandler } from './utils/errors.ts'

//create tables from schema.sql before anything uses the db
initDatabase()

// init fastify
const fastify = Fastify({
  logger: true
})

//enable cors so the frontend can hit apis, only the frontend's origin so other sites can't call the api from your browser
fastify.register(cors, { origin: 'http://localhost:3000', methods: ['GET', 'POST', 'PATCH', 'DELETE'] });

// every error response is { error: message }, see errors.ts
fastify.setErrorHandler(errorHandler)

fastify.setNotFoundHandler((request, reply) => {
  reply.code(404).send({ error: `Route ${request.method} ${request.url} not found` })
})

//serve downloaded songs/thumbnails so the frontend can use them directly as <audio>/<img> src urls
const { folderPath } = ensureMediaFolder('media')
fastify.register(fastifyStatic, { root: folderPath, prefix: '/media/' })

//register the song and playlist routes
fastify.register(songRoutes, {prefix: '/api'})
fastify.register(playlistRoutes, {prefix: '/api'})


// run the server on port 3001
fastify.listen({ port: 3001 }, function (err, address) {
  if (err) {
    // ex: port already in use, stop instead of leaving a process running that isn't serving anything
    fastify.log.error(err)
    process.exit(1)
  }
})