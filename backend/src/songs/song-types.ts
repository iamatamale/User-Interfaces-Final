export type NewSong = {
    songTitle : string
    author : string
    audioUrl : string
    thumbnailUrl: string
    videoId : string
    duration : number
}

export type Song = {
    id : number
    songTitle : string
    author : string
    audioUrl : string
    thumbnailUrl: string
    videoId : string
    // length in seconds
    duration : number
}
export type UpdateSongDto = {
    songTitle? : string
    author? : string
}
