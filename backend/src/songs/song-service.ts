// song logic used by the routes, no fastify/http code in here
import fs from 'fs'
import path from 'path'
import type { NewSong, Song, UpdateSongDto } from './song-types.ts'
import { ensureMediaFolder } from '../utils/paths.ts'
import { ytDlpWrap } from '../utils/ytdlp.ts'
import { ffmpegPath } from '../utils/ffmpeg.ts'
import { db } from '../db/database.ts'
import { NotFoundError, BadRequestError } from '../utils/errors.ts'


// throws NotFoundError if no song has that id
export function findOne(id : number): Song {
    const song = db.prepare('SELECT * FROM song where id = ?').get(id) as Song | undefined

    if (!song) {
        throw new NotFoundError(`Song ${id} not found`)
    }

    return song
}

// returns [] when there are no songs
export function findAll(): Song[] {
    return db.prepare('SELECT * FROM song').all() as Song[]
}

// updates the title and/or author, fields left undefined keep their current value
// only the db row changes, the files in the media folder keep their original names
export function updateSong(id : number, changes : UpdateSongDto): Song {
    const result = db.prepare(`
        UPDATE song
        SET songTitle = COALESCE(@songTitle, songTitle),
            author = COALESCE(@author, author)
        WHERE id = @id
    `).run({
        id,
        songTitle: changes.songTitle ?? null,
        author: changes.author ?? null
    })

    if (result.changes == 0) {
        throw new NotFoundError(`Song ${id} not found`)
    }

    return findOne(id)
}

// deletes the db row and the song's mp3 + thumbnail from the media folder
// playlist links are removed by the ON DELETE CASCADE in the schema
export function deleteSong(id : number){
    const song = findOne(id)

    db.prepare('DELETE FROM song WHERE id = ?').run(id)

    const { folderPath } = ensureMediaFolder('media')
    fs.rmSync(fromMediaUrl(folderPath, song.audioUrl), { force: true })
    fs.rmSync(fromMediaUrl(folderPath, song.thumbnailUrl), { force: true })
}

// inserts a song and returns it with its new id
function createSong(song : NewSong): Song {
    const result = db.prepare(`
        INSERT INTO song (songTitle, author, audioUrl, thumbnailUrl, videoId, duration)
        VALUES (@songTitle, @author, @audioUrl, @thumbnailUrl, @videoId, @duration)
    `).run(song)

    return findOne(Number(result.lastInsertRowid))
}

// downloads a video as an mp3 + thumbnail into the media folder, saves it to the db and returns the song
// throws BadRequestError for an invalid url or a video yt-dlp can't download
export async function downloadSong(videoUrl: string): Promise<Song> {
    const url = parseVideoUrl(videoUrl)

    //create / return path to media folder
    const { folderPath, songsDir, thumbnailsDir } = ensureMediaFolder('media')

    // look up the video id first so a repeat download returns the existing song without downloading again
    // '--' stops yt-dlp from reading the url as an option, --no-playlist ignores the &list= part of playlist links
    const videoId = (await runYtDlp(['--print', 'id', '--no-playlist', '--', url])).trim()

    const existing = db.prepare('SELECT * FROM song WHERE videoId = ?').get(videoId) as Song | undefined
    if (existing) {
        return existing
    }

    //download the mp3 with embedded thumbnail and the standalone thumbnail image
    // files are named after the video title + id so two videos with the same title don't overwrite each other
    const stdout = await runYtDlp([
        '-x',
        '--audio-format', 'mp3',
        '--embed-thumbnail',
        '--add-metadata',
        '--write-thumbnail',
        '--convert-thumbnails', 'jpg',
        '--no-playlist',
        '-o', path.join(songsDir, '%(title)s [%(id)s].%(ext)s'),
        '-o', `thumbnail:${path.join(thumbnailsDir, '%(title)s [%(id)s].%(ext)s')}`,
        '--print', '%(title)s',
        '--print', '%(uploader)s',
        '--print', '%(duration)s',
        '--print', 'after_move:filepath',
        '--ffmpeg-location', ffmpegPath,
        '--', url
    ])

    // prints come out in the order above, filepath is last since it prints after the download
    const [songTitle, author, duration, songPath] = stdout.trim().split('\n')
    const fileName = path.basename(songPath, '.mp3')
    const thumbnailPath = path.join(thumbnailsDir, `${fileName}.jpg`)

    return createSong({
        songTitle,
        author,
        audioUrl: toMediaUrl(folderPath, songPath),
        thumbnailUrl: toMediaUrl(folderPath, thumbnailPath),
        videoId,
        // duration is NA for things like livestreams
        duration: Math.round(Number(duration)) || 0
    })
}

// only allow http(s) urls, anything else is rejected before it gets near yt-dlp
function parseVideoUrl(videoUrl: string): string {
    let url: URL
    try {
        url = new URL(videoUrl)
    } catch {
        throw new BadRequestError('video_url must be a valid url')
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new BadRequestError('video_url must be an http or https url')
    }

    return url.href
}

// runs yt-dlp and turns its "ERROR: ..." output (video unavailable, private, unsupported url) into a BadRequestError
// anything else (ex: yt-dlp missing) is rethrown as-is so it becomes a 500
async function runYtDlp(args: string[]): Promise<string> {
    try {
        return await ytDlpWrap.execPromise(args)
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        const ytDlpError = message.split('\n').find(line => line.startsWith('ERROR: '))

        if (ytDlpError) {
            throw new BadRequestError(ytDlpError.slice('ERROR: '.length))
        }
        throw err
    }
}

//build urls the frontend can use for <audio>/<img> src
// reserved chars like + and = are left unencoded since the router won't decode them
// and fastify-static would look for a file literally named %2B
function toMediaUrl(folderPath: string, filePath: string): string {
    return '/media/' + path
        .relative(folderPath, filePath)
        .split(path.sep)
        .map(segment => encodeURIComponent(segment).replace(/%(24|26|2B|2C|3A|3B|3D|40)/gi, decodeURIComponent))
        .join('/')
}

// reverse of toMediaUrl, turns a /media/ url back into a file path on disk
function fromMediaUrl(folderPath: string, mediaUrl: string): string {
    const segments = mediaUrl
        .slice('/media/'.length)
        .split('/')
        .map(decodeURIComponent)

    return path.join(folderPath, ...segments)
}
