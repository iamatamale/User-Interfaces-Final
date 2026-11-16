export type NewPlaylist = {
    playlistTitle : string
    thumbnailUrl? : string | null
}

export type Playlist = {
    id : number
    playlistTitle : string
    thumbnailUrl : string | null
    createdAt : string
    // calculated in the query, not stored
    songCount : number
    // total length of the playlist's songs in seconds
    totalDuration : number
}
export type UpdatePlaylistDto = {
    playlistTitle? : string
    // null removes the thumbnail
    thumbnailUrl? : string | null
}

export type PlaylistSongReference = {
    id : number
    playlistId : number
    songId : number
    addedAt : string
}
