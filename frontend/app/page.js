'use client'
import Image from "next/image";
import { useState } from "react";
import { Input, Button, Space } from "antd";

//default backend url
export const be_url = 'http://localhost:3001/api'
export default function Home() {

  const [youtubeURL, setYoutubeURL] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  //download youtube url
  const handleVideoDownload = async () => {
    setLoading(true)
    try {
      //call backend api
      const res = await fetch(`${be_url}/downloadVideo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          video_url: youtubeURL 
        }),
      })
      const data = await res.json()
      setResult(data)
    } catch (err) {
      setResult({ success: false, message: err.message })
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="flex gap-4 flex-col flex-1 items-center justify-center" style={{color:'black'}}>
      <Space orientation="vertical" align="center">
        Input Youtube URL
        <Input // input box for URL
        style={{width: 300}}
        value={youtubeURL}
        onChange={(e) => setYoutubeURL(e.target.value)}
        placeholder="https://www.youtube.com/watch?v=....">
        </Input>
      </Space>
      
      <Button 
        onClick={handleVideoDownload} 
        loading={loading}>
          Click to Download
      </Button>
      
      {result && (
        <pre>{JSON.stringify(result, null, 2)}</pre>
      )}
    </div>
  );
}
