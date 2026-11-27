// seconds -> "3:05" (song lengths, progress bar)
export function formatTime(time) {
    if (!time || isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

// seconds -> "47 min" or "1 hr 5 min" (total length of a list of songs)
export function formatTotalDuration(totalSeconds) {
    const totalMinutes = Math.round((totalSeconds || 0) / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return hours > 0 ? `${hours} hr ${minutes} min` : `${minutes} min`;
}
