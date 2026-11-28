import React, { useState, useRef } from 'react';
import { Input, Popconfirm } from 'antd';
import { Pencil, Trash2 } from 'lucide-react';
import { colors } from '../theme';
import { ScrollingText } from './scrollingText';

// left sidebar: "now playing", "all songs" plus every playlist, and "+ new playlist" to create one
// selectedId is null when "All Songs" is selected
// playerOpen: the big cassette player is showing, so "now playing" is highlighted instead of a list
// onOpenPlayer: called when "now playing" is clicked
// isPlaying: shows the little red bars next to "now playing"
// onRename(id, title): saves a new playlist name, returns true on success
export const Sidebar = ({ playlists, selectedId, onSelect, onCreate, onDelete, onRename, playerOpen = false, onOpenPlayer, isPlaying = false }) => {
    const [newTitle, setNewTitle] = useState('');
    const [creating, setCreating] = useState(false);
    // the new playlist box only shows after clicking "+ new playlist"
    const [showInput, setShowInput] = useState(false);
    // the playlist being renamed (null = none) and the text in its box
    const [renamingId, setRenamingId] = useState(null);
    const [renameText, setRenameText] = useState('');
    const [savingRename, setSavingRename] = useState(false);
    const savingRenameRef = useRef(false);

    const startRename = (playlist) => {
        setRenamingId(playlist.id);
        setRenameText(playlist.playlistTitle);
    };

    // empty or unchanged names just close the box without calling the backend
    const saveRename = async () => {
        // enter saves and then the box disappears, which can also fire blur (another save);
        // the ref blocks that second save straight away, before the re-render
        if (renamingId === null || savingRenameRef.current) return;
        const playlist = playlists.find(p => p.id === renamingId);
        const title = renameText.trim();
        if (!title || !playlist || title === playlist.playlistTitle) {
            setRenamingId(null);
            return;
        }
        savingRenameRef.current = true;
        setSavingRename(true);
        const ok = await onRename(renamingId, title);
        savingRenameRef.current = false;
        setSavingRename(false);
        // on failure the box stays open so the name can be fixed (the error shows at the top of the page)
        if (ok) setRenamingId(null);
    };

    // the little pencil / trash buttons on the right of each playlist
    const iconButtonStyle = {
        position: 'absolute',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        color: colors.muted,
        padding: '4px',
        display: 'flex'
    };

    const handleCreate = async () => {
        const title = newTitle.trim();
        if (!title) return;
        setCreating(true);
        // onCreate returns true when the playlist was made, so the box only clears on success
        const ok = await onCreate(title);
        setCreating(false);
        if (ok) {
            setNewTitle('');
            setShowInput(false);
        }
    };

    // selected rows get a darker background and a red bar on the left (the inset box-shadow)
    const itemStyle = (selected) => ({
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        width: '100%',
        padding: '12px 24px',
        border: 'none',
        background: selected ? colors.active : 'transparent',
        boxShadow: selected ? `inset 6px 0 0 ${colors.red}` : 'none',
        color: colors.text,
        fontFamily: 'inherit',
        fontSize: '15px',
        letterSpacing: 'inherit',
        cursor: 'pointer',
        textAlign: 'left'
    });

    return (
        <aside
            style={{
                width: '260px',
                flexShrink: 0,
                padding: '24px 0',
                background: colors.panel,
                border: `1px solid ${colors.line}`,
                borderRadius: '6px',
                color: colors.text,
                display: 'flex',
                flexDirection: 'column'
            }}
        >
            <button onClick={onOpenPlayer} style={{ ...itemStyle(playerOpen), justifyContent: 'space-between' }}>
                now playing
                {/* three red bars while music is playing */}
                {isPlaying && (
                    <span style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '16px' }}>
                        <span style={{ width: '4px', height: '60%', background: colors.red }} />
                        <span style={{ width: '4px', height: '100%', background: colors.red }} />
                        <span style={{ width: '4px', height: '40%', background: colors.red }} />
                    </span>
                )}
            </button>

            <div style={{ fontSize: '13px', color: colors.muted, margin: '22px 24px 8px', paddingBottom: '14px', borderBottom: `2px solid ${colors.line}`, letterSpacing: '0.12em' }}>
                PLAYLISTS
            </div>

            <button onClick={() => onSelect(null)} style={itemStyle(!playerOpen && selectedId === null)}>
                all songs
            </button>

            {playlists.length === 0 && (
                <div style={{ fontSize: '13px', color: colors.muted, padding: '8px 24px' }}>no playlists yet</div>
            )}

            {playlists.map((p) => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                    {renamingId === p.id ? (
                        // renaming: the name turns into a text box (enter or clicking away saves, escape cancels)
                        <div style={{ ...itemStyle(true), cursor: 'default' }}>
                            <Input
                                autoFocus
                                variant="underlined"
                                value={renameText}
                                disabled={savingRename}
                                onChange={(e) => setRenameText(e.target.value)}
                                onPressEnter={saveRename}
                                onKeyDown={(e) => e.key === 'Escape' && setRenamingId(null)}
                                onBlur={saveRename}
                                onFocus={(e) => e.target.select()}
                                aria-label="Playlist name"
                            />
                        </div>
                    ) : (
                        <>
                            {/* marquee-host: hovering the row scrolls a name that doesn't fit */}
                            {/* double-clicking the name also starts renaming */}
                            <button
                                onClick={() => onSelect(p.id)}
                                onDoubleClick={() => startRename(p)}
                                className="marquee-host"
                                style={{ ...itemStyle(!playerOpen && selectedId === p.id), minWidth: 0, paddingRight: '72px' }}
                            >
                                <ScrollingText mode="hover" style={{ flex: 1 }}>
                                    {p.playlistTitle}
                                </ScrollingText>
                                <span style={{ fontVariantNumeric: 'tabular-nums' }}>{p.songCount}</span>
                            </button>
                            <button title="Rename playlist" onClick={() => startRename(p)} style={{ ...iconButtonStyle, right: '38px' }}>
                                <Pencil size={14} />
                            </button>
                            <Popconfirm title="Delete this playlist?" description="The songs are kept." onConfirm={() => onDelete(p.id)}>
                                <button title="Delete playlist" style={{ ...iconButtonStyle, right: '12px' }}>
                                    <Trash2 size={14} />
                                </button>
                            </Popconfirm>
                        </>
                    )}
                </div>
            ))}

            {/* create a playlist, pushed to the bottom of the sidebar */}
            <div style={{ marginTop: 'auto', padding: '16px 24px 0' }}>
                {showInput ? (
                    <Input
                        autoFocus
                        variant="underlined"
                        value={newTitle}
                        disabled={creating}
                        onChange={(e) => setNewTitle(e.target.value)}
                        onPressEnter={handleCreate}
                        // escape, or clicking away from an empty box, hides it again
                        onKeyDown={(e) => e.key === 'Escape' && setShowInput(false)}
                        onBlur={() => !newTitle && setShowInput(false)}
                        placeholder="playlist name, then enter"
                    />
                ) : (
                    <button
                        onClick={() => setShowInput(true)}
                        className="hover:underline"
                        style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: '16px', letterSpacing: 'inherit', color: colors.red }}
                    >
                        + new playlist
                    </button>
                )}
            </div>
        </aside>
    )
}