import { NextRequest, NextResponse } from 'next/server'
import { searchYouTubeVideos } from '@/lib/youtube-search'

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim()
  const maxResults = Math.min(Math.max(Number(request.nextUrl.searchParams.get('maxResults') || '5'), 1), 15)

  if (!query) {
    return NextResponse.json({ error: 'Missing query parameter q' }, { status: 400 })
  }

  const videoIds = await searchYouTubeVideos(query, maxResults)

  if (videoIds.length > 0) {
    return NextResponse.json({
      videoIds,
      videoUrl: `https://www.youtube.com/watch?v=${videoIds[0]}`,
    })
  }

  return NextResponse.json({ videoIds: [], videoUrl: null })
}
