// yt-dlp-wrap's cjs build has no __esModule marker, so the default export
// lands nested under .default when imported from esm
import pkg from 'yt-dlp-wrap'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'

const YTDlpWrap = pkg.default
const dirname = path.dirname(fileURLToPath(import.meta.url))

// utils -> src -> backend -> bin
const binDir = path.resolve(dirname, '..', '..', 'bin')
const binaryPath = path.join(binDir, os.platform() === 'win32' ? 'yt-dlp.exe' : 'yt-dlp')

// download yt-dlp into the project bin folder on first run 
if (!fs.existsSync(binaryPath)) {
    fs.mkdirSync(binDir, { recursive: true })
    await YTDlpWrap.downloadFromGithub(binaryPath)
}

export const ytDlpWrap = new YTDlpWrap(binaryPath)
