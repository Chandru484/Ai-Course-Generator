// Server-side YouTube search helper with organic videoRenderer filtering & cache
const searchCache = new Map<string, string[]>()

async function fetchFromYouTubeDataApi(query: string, maxResults: number): Promise<string[]> {
  const apiKey = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY
  if (!apiKey) return []

  try {
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&q=${encodeURIComponent(query)}&maxResults=${maxResults}&key=${apiKey}`,
      { signal: AbortSignal.timeout(4000) }
    )
    if (!response.ok) return []

    const data = await response.json()
    return (data.items || [])
      .map((item: { id?: { videoId?: string } }) => item?.id?.videoId)
      .filter((id: unknown): id is string => typeof id === 'string' && id.length === 11)
  } catch {
    return []
  }
}

async function fetchFromYouTubeSearchHtml(query: string, maxResults: number): Promise<string[]> {
  try {
    const response = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(5000),
      }
    )
    if (!response.ok) return []

    const html = await response.text()
    const uniqueIds: string[] = []

    // Prefer organic videoRenderer entries first to avoid ads/sidebar noise
    const rendererMatches = Array.from(html.matchAll(/"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"/g))
    for (const match of rendererMatches) {
      const id = match[1]
      if (!uniqueIds.includes(id)) {
        uniqueIds.push(id)
        if (uniqueIds.length >= maxResults) return uniqueIds
      }
    }

    // Fallback to general videoId matches if needed
    const generalMatches = Array.from(html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g))
    for (const match of generalMatches) {
      const id = match[1]
      if (!uniqueIds.includes(id)) {
        uniqueIds.push(id)
        if (uniqueIds.length >= maxResults) break
      }
    }

    return uniqueIds
  } catch {
    return []
  }
}

export async function searchYouTubeVideos(query: string, maxResults = 8): Promise<string[]> {
  const cleanQuery = query.trim()
  if (!cleanQuery) return []

  const clampedMax = Math.min(Math.max(maxResults, 1), 15)
  const cacheKey = `${cleanQuery.toLowerCase()}::${clampedMax}`
  const cached = searchCache.get(cacheKey)
  if (cached && cached.length > 0) {
    return cached
  }

  let videoIds = await fetchFromYouTubeDataApi(cleanQuery, clampedMax)
  if (videoIds.length === 0) {
    videoIds = await fetchFromYouTubeSearchHtml(cleanQuery, clampedMax)
  }

  if (videoIds.length > 0) {
    searchCache.set(cacheKey, videoIds)
  }

  return videoIds
}
