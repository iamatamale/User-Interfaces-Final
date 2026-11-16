// ffmpeg-static downloads the static ffmpeg binary
import ffmpegStatic from 'ffmpeg-static'

// ffmpeg-static's types declare an esm default export, but the package is cjs
// (module.exports = path), so at runtime the default import is the path itself
const ffmpegStaticPath = ffmpegStatic as unknown as string | null

// ffmpeg-static exports null when there's no binary for this platform
if (!ffmpegStaticPath) {
    throw new Error('ffmpeg-static has no ffmpeg binary for this platform')
}

export const ffmpegPath: string = ffmpegStaticPath
