'use client'
import Image from "next/image";
import { useState } from "react";
import { Input, Button, Space } from "antd";
import { AudioPlayer } from "./Components/audioPlayer";
import { be_url } from "./config";

// append api for apis
const be_api_url = be_url+'/api'
export default function Home() {

  const [youtubeURL, setYoutubeURL] = useState('')
  const [song, setSong] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  //download youtube url
  const handleVideoDownload = async () => {
    setLoading(true)
    setError(null)
    try {
      //call backend api
      const res = await fetch(`${be_api_url}/songs/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_url: youtubeURL
        }),
      })
      const data = await res.json()

      // success returns the song, errors return { error: message }
      if (res.ok) {
        setSong(data)
      } else {
        setSong(null)
        setError(data.error)
      }
    } catch (err) { // backend not running / network error
      setSong(null)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex gap-4 flex-col flex-1 items-center justify-center" style={{color:'black'}}>
      <Space orientation="vertical" align="center">
        Input Youtube URL
        <Space orientation="horizontal">
          {/* input box for URL */}
          <Input 
            style={{width: 300}}
            value={youtubeURL}
            allowClear
            onChange={(e) => setYoutubeURL(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=...."
            allowClear>
          </Input>
          {/* download video button */}
          <Button 
            onClick={handleVideoDownload} 
            loading={loading}
          >
            Click to Download
          </Button>
        </Space>
        
      </Space>
      
      
      {/* api result */}
      {error && <div style={{ color: 'red' }}>{error}</div>}
      {song && (
        <>
        <pre>{JSON.stringify(song, null, 2)}</pre>
        <AudioPlayer song={song} />
        </>
      )}
    </div>
  );
}
