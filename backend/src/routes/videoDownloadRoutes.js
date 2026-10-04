//route to download a video, current only returns the url sent to it
// to add another route, just create another fastify.x function within
// the exported function
import path from 'path'
import { ensureMediaFolder } from '../utils/paths.js'
import { ytDlpWrap } from '../utils/ytdlp.js'
import { ffmpegPath } from '../utils/ffmpeg.js'

export function videoRoutes(fastify){
    //api url is http://localhost:3001/api + /api/downloadVideo
    fastify.post('/api/downloadVideo', async(request,reply) => {
        try{
            //get the variable from the request body
            //todo validate youtube url
            const { video_url } = request.body

            // no url entered into input box
            if (!video_url) {
                return reply.status(400).send({
                    success: false,
                    error: 'Video download API',
                    message: 'video_url is required'
                })
            }
            //todo trim illegal character out of file titles

            //create / return path to media folder
            const { folderPath, songsDir, thumbnailsDir } = ensureMediaFolder('media')

            //download the mp3 with embedded thumbnail and the standalone thumbnail image
            // files are named after video name
            const stdout = await ytDlpWrap.execPromise([
                '-x',
                '--audio-format', 'mp3',
                '--embed-thumbnail',
                '--add-metadata',
                '--write-thumbnail',
                '--convert-thumbnails', 'jpg',
                '-o', path.join(songsDir, '%(title)s.%(ext)s'),
                '-o', `thumbnail:${path.join(thumbnailsDir, '%(title)s.%(ext)s')}`,
                '--print', '%(uploader)s',
                '--print', 'after_move:filepath',
                '--ffmpeg-location', ffmpegPath,
                video_url
            ])

            // uploader prints first, filepath prints last
            const [author, songPath] = stdout.trim().split('\n')
            const songName = path.basename(songPath, '.mp3')
            const thumbnailPath = path.join(thumbnailsDir, `${songName}.jpg`)

            //build urls the frontend can use for <audio>/<img> src
            const toMediaUrl = (filePath) => '/media/' + path
                .relative(folderPath, filePath)
                .split(path.sep)
                .map(encodeURIComponent)
                .join('/')

            return {
                success: true,
                song_title: songName,
                author,
                audioUrl: toMediaUrl(songPath),
                thumbnailUrl: toMediaUrl(thumbnailPath)
            }
        }catch(err){ //error if api fails
            return reply.status(500).send({
                success: false, 
                error: 'Video download API',
                cause: err.cause, 
                message: err.message})
        }
    })
}