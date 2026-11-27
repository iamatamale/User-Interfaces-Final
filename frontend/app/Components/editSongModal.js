import React, { useState } from 'react';
import { Modal, Input } from 'antd';

// popup for changing a song's title and author
// song: the song being edited, or null when the popup is closed
// onSave({ songTitle, author }): saves to the backend, throws with a message if it fails
// the page gives this a key of the song's id, so the inputs reset each time a different song is opened
export const EditSongModal = ({ song, onSave, onCancel }) => {
    const [songTitle, setSongTitle] = useState(song?.songTitle ?? '');
    const [author, setAuthor] = useState(song?.author ?? '');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    const handleSave = async () => {
        // the backend only accepts non-empty strings
        if (!songTitle.trim() || !author.trim()) {
            setError('Title and author can\'t be empty');
            return;
        }
        setSaving(true);
        setError(null);
        try {
            await onSave({ songTitle: songTitle.trim(), author: author.trim() });
        } catch (err) {
            setError(err.message);
            setSaving(false);
        }
    };

    return (
        <Modal
            title="Edit song"
            open={!!song}
            onOk={handleSave}
            onCancel={onCancel}
            okText="Save"
            confirmLoading={saving}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
                <label>
                    <div style={{ fontSize: '13px', color: '#666', marginBottom: '4px' }}>Title</div>
                    <Input value={songTitle} onChange={(e) => setSongTitle(e.target.value)} onPressEnter={handleSave} />
                </label>
                <label>
                    <div style={{ fontSize: '13px', color: '#666', marginBottom: '4px' }}>Author</div>
                    <Input value={author} onChange={(e) => setAuthor(e.target.value)} onPressEnter={handleSave} />
                </label>
                {error && <div style={{ color: 'red' }}>{error}</div>}
            </div>
        </Modal>
    )
}
