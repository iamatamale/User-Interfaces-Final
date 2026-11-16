// helper for resolving paths relative to the  root
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// utils -> src -> backend ->  root
export const ROOT_DIR = path.resolve(dirname, '..', '..', '..')

// creates if missing and returns the absolute path to a folder that sits next to backend/ and frontend/
export function ensureMediaFolder(folderName: string) {
    const folderPath = path.join(ROOT_DIR, folderName)
    fs.mkdirSync(folderPath, { recursive: true })

    const songsDir = path.join(folderPath, 'songs')
    const thumbnailsDir = path.join(folderPath, 'thumbnails')

    fs.mkdirSync(songsDir, { recursive: true })
    fs.mkdirSync(thumbnailsDir, { recursive: true })

    return { folderPath, songsDir, thumbnailsDir }
}
