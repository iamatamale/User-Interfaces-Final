//route to download a video, current only returns the url sent to it
// to add another route, just create another fastify.x function within
// the exported function
export function videoRoutes(fastify){
    //api url is http://localhost:3001/api + /api/downloadVideo
    fastify.post('/api/downloadVideo', async(request,reply) => {
        try{
            //get the variable from the request body
            const { video_url } = request.body

            // no url entered into input box
            if (!video_url) {
                return reply.status(400).send({
                    success: false,
                    error: 'Video download API',
                    message: 'video_url is required'
                })
            }

            //todo actualy download the mp3

            return {success: true, data: video_url}
        }catch(err){ //error if api fails
            return reply.status(500).send({
                success: false, 
                error: 'Video download API', 
                message: err.message})
        }
    })
}