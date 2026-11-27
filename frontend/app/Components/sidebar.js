import React, { useState } from 'react';
import { Input, Button, Popconfirm } from 'antd';
import { ListMusic, Music, Trash2 } from 'lucide-react';

// left sidebar: "All Songs" plus every playlist, with a box to create a new one
// selectedId is null when "All Songs" is selected
export const Sidebar = ({ playlists, selectedId, onSelect, onCreate, onDelete }) => {
    const [newTitle, setNewTitle] = useState('');
    const [creating, setCreating] = useState(false);

    const handleCreate = async () => {
        const title = newTitle.trim();
        if (!title) return;
        setCreating(true);
        // onCreate returns true when the playlist was made, so the box only clears on success
        const ok = await onCreate(title);
        setCreating(false);
        if (ok) setNewTitle('');
    };

    const itemStyle = (selected) => ({
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        width: '100%',
        padding: '8px 10px',
        borderRadius: '8px',
        border: 'none',
        background: selected ? '#E6F0FA' : 'transparent',
        color: selected ? '#1F5FA0' : '#333',
        fontWeight: selected ? 600 : 400,
        cursor: 'pointer',
        textAlign: 'left'
    });

    return (
        <aside
            style={{
                width: '240px',
                flexShrink: 0,
                padding: '16px 12px',
                borderRight: '1px solid #E3E8EF',
                background: '#FAFBFC',
                color: 'black',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
            }}
        >
            <button onClick={() => onSelect(null)} style={itemStyle(selectedId === null)}>
                <Music size={18} />
                All Songs
            </button>

            <div style={{ fontSize: '12px', fontWeight: 600, color: '#888', margin: '16px 10px 4px', textTransform: 'uppercase' }}>
                Playlists
            </div>

            {playlists.length === 0 && (
                <div style={{ fontSize: '13px', color: '#888', padding: '4px 10px' }}>No playlists yet</div>
            )}

            {playlists.map((p) => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center' }}>
                    <button onClick={() => onSelect(p.id)} style={{ ...itemStyle(selectedId === p.id), minWidth: 0 }}>
                        <ListMusic size={18} style={{ flexShrink: 0 }} />
                        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {p.playlistTitle}
                        </span>
                        <span style={{ fontSize: '12px', color: '#888' }}>{p.songCount}</span>
                    </button>
                    <Popconfirm title="Delete this playlist?" description="The songs are kept." onConfirm={() => onDelete(p.id)}>
                        <button title="Delete playlist" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#999', padding: '4px', display: 'flex' }}>
                            <Trash2 size={15} />
                        </button>
                    </Popconfirm>
                </div>
            ))}

            {/* create a playlist */}
            <div style={{ display: 'flex', gap: '6px', marginTop: '12px' }}>
                <Input
                    size="small"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    onPressEnter={handleCreate}
                    placeholder="New playlist"
                />
                <Button size="small" onClick={handleCreate} loading={creating}>Add</Button>
            </div>
        </aside>
    )
}
