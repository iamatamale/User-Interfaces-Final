// yt-dlp-wrap's cjs build has no __esModule marker, so the default export
// lands nested under .default when imported from esm
import pkg from 'yt-dlp-wrap'
const YTDlpWrap = pkg.default

// yt-dlp has to be available on path
export const ytDlpWrap = new YTDlpWrap()
