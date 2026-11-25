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

// file whose modified time records the last successful update check
const lastUpdatePath = path.join(binDir, '.last-update-check')
const ONE_DAY_MS = 24 * 60 * 60 * 1000

// download yt-dlp into the project bin folder on first run
if (!fs.existsSync(binaryPath)) {
    fs.mkdirSync(binDir, { recursive: true })
    await YTDlpWrap.downloadFromGithub(binaryPath)
    fs.writeFileSync(lastUpdatePath, '')
}

export const ytDlpWrap = new YTDlpWrap(binaryPath)

// youtube changes often enough that old yt-dlp versions stop working, so update at most once a day
// (not on every start, since --watch restarts a lot and github rate limits the update check)
// if it fails (ex: offline) the current version is kept and it tries again next start
const lastUpdate = fs.existsSync(lastUpdatePath) ? fs.statSync(lastUpdatePath).mtimeMs : 0
if (Date.now() - lastUpdate > ONE_DAY_MS) {
    try {
        await ytDlpWrap.execPromise(['-U'])
        fs.writeFileSync(lastUpdatePath, '')
    } catch (err) {
        console.warn('yt-dlp update check failed, using the current version', err instanceof Error ? err.message : err)
    }
}
