// import fastify
import Fastify from 'fastify'
import { videoRoutes } from './routes/videoDownloadRoutes.js'
import cors from '@fastify/cors'

// init fastify
const fastify = Fastify({
  logger: true
})

//enable cors so the frontend can hit apis
fastify.register(cors, { origin: true, methods: ['GET', 'POST', 'PUT', 'DELETE'] });

//register the routes in the videoDownloadRoutes file
fastify.register(videoRoutes)

// run the server on port 3001
fastify.listen({ port: 3001 }, function (err, address) {
  if (err) {
    fastify.log.error(err)
  }
})