import React, { useState } from 'react';
import { Input, Popconfirm } from 'antd';
import { Trash2 } from 'lucide-react';
import { colors } from '../theme';
import { ScrollingText } from './scrollingText';

// left sidebar: "now playing", "all songs" plus every playlist, and "+ new playlist" to create one
// selectedId is null when "All Songs" is selected
// playerOpen: the big cassette player is showing, so "now playing" is highlighted instead of a list
// onOpenPlayer: called when "now playing" is clicked
// isPlaying: shows the little red bars next to "now playing"
export const Sidebar = ({ playlists, selectedId, onSelect, onCreate, onDelete, playerOpen = false, onOpenPlayer, isPlaying = false }) => {
    const [newTitle, setNewTitle] = useState('');
    const [creating, setCreating] = useState(false);
    // the new playlist box only shows after clicking "+ new playlist"
    const [showInput, setShowInput] = useState(false);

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
                    {/* marquee-host: hovering the row scrolls a name that doesn't fit */}
                    <button onClick={() => onSelect(p.id)} className="marquee-host" style={{ ...itemStyle(!playerOpen && selectedId === p.id), minWidth: 0, paddingRight: '44px' }}>
                        <ScrollingText mode="hover" style={{ flex: 1 }}>
                            {p.playlistTitle}
                        </ScrollingText>
                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{p.songCount}</span>
                    </button>
                    <Popconfirm title="Delete this playlist?" description="The songs are kept." onConfirm={() => onDelete(p.id)}>
                        <button title="Delete playlist" style={{ position: 'absolute', right: '12px', background: 'transparent', border: 'none', cursor: 'pointer', color: colors.muted, padding: '4px', display: 'flex' }}>
                            <Trash2 size={14} />
                        </button>
                    </Popconfirm>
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