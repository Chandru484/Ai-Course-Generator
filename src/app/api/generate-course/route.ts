import { NextRequest, NextResponse } from 'next/server'
import { CourseGenerationRequest, Chapter, Course } from '@/types'
import { searchYouTubeVideos } from '@/lib/youtube-search'

interface RawChapter {
  title: string
  description: string
  content: string
  objectives: string[]
  exercises: string[]
  duration: string
  videoSearchQuery?: string
}

function getTargetChapterCount(totalHours: number): number {
  if (totalHours <= 1.5) return 4
  if (totalHours <= 4) return 5
  if (totalHours <= 8) return 6
  return 7
}

function parseDurationMinutes(durationStr?: string): number {
  if (!durationStr) return 0
  const text = durationStr.toLowerCase()
  let minutes = 0

  const hourMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)/)
  if (hourMatch) {
    minutes += Math.round(parseFloat(hourMatch[1]) * 60)
  }

  const minMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)/)
  if (minMatch) {
    minutes += Math.round(parseFloat(minMatch[1]))
  }

  if (minutes === 0) {
    const bareNum = text.match(/(\d+)/)
    if (bareNum) minutes = parseInt(bareNum[1], 10)
  }

  return minutes
}

function formatDuration(minutes: number): string {
  const rounded = Math.max(5, Math.round(minutes))
  if (rounded < 60) return `${rounded} minutes`
  const hrs = Math.floor(rounded / 60)
  const rem = rounded % 60
  if (rem === 0) return hrs === 1 ? '1 hour' : `${hrs} hours`
  return `${hrs}h ${rem}m`
}

function normalizeChapterDurations(chapters: RawChapter[], totalMinutes: number): RawChapter[] {
  if (chapters.length === 0) return chapters

  const parsed = chapters.map(ch => Math.max(5, parseDurationMinutes(ch.duration) || Math.round(totalMinutes / chapters.length)))
  const currentSum = parsed.reduce((acc, m) => acc + m, 0)

  const scaled = parsed.map(m => Math.max(5, Math.round((m / currentSum) * totalMinutes)))
  const scaledSum = scaled.reduce((acc, m) => acc + m, 0)
  const diff = totalMinutes - scaledSum

  // Adjust the last chapter so the total matches the user's defined duration exactly
  scaled[scaled.length - 1] = Math.max(5, scaled[scaled.length - 1] + diff)

  return chapters.map((ch, idx) => ({
    ...ch,
    duration: formatDuration(scaled[idx]),
  }))
}

function cleanChapterTitleForSearch(title: string): string {
  return title
    .replace(/^\d+[\.\)\-:\s]+/, '')
    .replace(/\b(foundations of|deep dive|capstone project|introduction to|overview of|end-to-end)\b/gi, '')
    .replace(/[:\-|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function generateRealisticChapters(
  req: CourseGenerationRequest,
  chapterCount: number,
  totalMinutes: number
): RawChapter[] {
  const topic = req.topic.trim()
  const diff = req.difficulty || 'beginner'
  const audience = req.targetAudience || 'ambitious learners'

  const templates: Array<{
    title: string
    description: string
    content: string
    objectives: string[]
    exercises: string[]
    weight: number
    videoSearchQuery: string
  }> = [
    {
      title: `1. Foundations & Core Concepts of ${topic}`,
      description: `Understand the core architecture, essential principles, and mental models of ${topic}.`,
      content: `Welcome to the comprehensive guide on ${topic}. In this opening module, we establish the fundamental mental models required to excel as a ${diff} learner.

### Key Conceptual Pillars
- **Why ${topic} Matters**: Modern workflows demand speed, precision, and reliability. Mastering ${topic} gives ${audience} a decisive advantage.
- **System Architecture**: We dissect how components communicate and the primary abstractions that make ${topic} robust.
- **Terminology & Vocabulary**: Demystifying industry terms so you can read official documentation and collaborate fluently.

### Step-by-Step Overview
1. Inspect your current development or working environment.
2. Verify you have standard toolchains installed.
3. Understand the input-to-output pipeline that governs ${topic}.`,
      objectives: [
        `Define core concepts and vocabulary of ${topic}`,
        `Explain how ${topic} operates under real-world conditions`,
        `Set up your workspace and development environment`
      ],
      exercises: [
        `Write down your specific learning goals for ${topic}`,
        `Summarize the 3 core principles in your own words`
      ],
      weight: 0.8,
      videoSearchQuery: `${topic} crash course introduction for ${diff}`
    },
    {
      title: `2. Environment Setup & Essential Tooling for ${topic}`,
      description: `Hands-on configuration, tooling ecosystem, and your first working implementation in ${topic}.`,
      content: `Now that you understand the background, we dive straight into practical execution.

### Tooling Ecosystem
Every successful practitioner of ${topic} relies on a predictable setup. We configure the standard tools, libraries, or workflows needed to produce reliable work.

### Practical Walkthrough
- Configuration files and environment initialization
- Building your first minimal viable implementation in ${topic}
- Common troubleshooting steps for setup issues`,
      objectives: [
        `Configure your environment for ${topic} with zero friction`,
        `Execute your first end-to-end task successfully`,
        `Identify and resolve common configuration pitfalls`
      ],
      exercises: [
        `Create a starter project and run its baseline checks`,
        `Test and verify your local setup with a sample task`
      ],
      weight: 0.9,
      videoSearchQuery: `${topic} setup installation getting started tutorial`
    },
    {
      title: `3. Core Patterns & Practical Workflows in ${topic}`,
      description: `Master the day-to-day patterns, structures, and practical techniques used in ${topic}.`,
      content: `In this chapter, we unpack the patterns that separate novices from experienced practitioners of ${topic}.

### Structural Patterns
- **Data Flow & Organization**: How information moves cleanly and predictably.
- **Modularity**: Organizing logic into reusable, maintainable building blocks.
- **Error Handling & Resilience**: Defensive strategies designed for real edge cases.`,
      objectives: [
        `Implement clean structural patterns in ${topic}`,
        `Organize work into modular, reusable units`,
        `Handle edge cases gracefully`
      ],
      exercises: [
        `Refactor a basic example into modular components`,
        `Add validation and error handling for edge-case inputs`
      ],
      weight: 1.1,
      videoSearchQuery: `${topic} core concepts examples tutorial`
    },
    {
      title: `4. Intermediate Applications & Real-World Use Cases`,
      description: `Apply ${topic} to realistic scenarios, integrations, and multi-step problem solving.`,
      content: `Theory meets reality in this module as we apply ${topic} to practical, real-world scenarios.

### Real-World Workflows
- Breaking down complex requirements into manageable steps
- Integrating ${topic} with complementary tools and APIs
- Evaluating trade-offs between different implementation approaches`,
      objectives: [
        `Solve multi-step problems using ${topic}`,
        `Integrate external data or tools into your workflow`,
        `Evaluate design trade-offs effectively`
      ],
      exercises: [
        `Build a focused mini-project solving a real problem`,
        `Document the trade-offs of your chosen approach`
      ],
      weight: 1.1,
      videoSearchQuery: `${topic} real world project examples tutorial`
    },
    {
      title: `5. Advanced Techniques & Optimization in ${topic}`,
      description: `Performance tuning, scalability best practices, and reliability improvements for ${topic}.`,
      content: `At the ${diff} tier, building things that merely work is not enough—they must be fast, resilient, and maintainable.

### Optimization Strategies
- **Profiling & Bottlenecks**: Measuring before optimizing.
- **Efficiency & Caching**: Reducing overhead with smart patterns.
- **Security & Best Practices**: Protecting your ${topic} implementation against common pitfalls.`,
      objectives: [
        `Measure and profile bottlenecks in ${topic}`,
        `Apply efficiency techniques to improve performance`,
        `Audit your implementation against best practices`
      ],
      exercises: [
        `Benchmark a baseline implementation`,
        `Apply an optimization and measure the improvement`
      ],
      weight: 1.1,
      videoSearchQuery: `${topic} advanced techniques best practices tutorial`
    },
    {
      title: `6. Testing, Debugging & Quality Assurance`,
      description: `Verify correctness, catch regressions early, and maintain high quality in ${topic}.`,
      content: `Reliable ${topic} work requires systematic verification and debugging habits.

### Quality Practices
- Designing repeatable test cases for critical workflows
- Isolating root causes quickly using structured debugging
- Reviewing and refactoring for long-term maintainability`,
      objectives: [
        `Write structured verification checks for ${topic}`,
        `Diagnose and fix bugs systematically`,
        `Maintain clean, readable project structure`
      ],
      exercises: [
        `Create a test checklist for your project`,
        `Debug and fix an intentional edge-case failure`
      ],
      weight: 1.0,
      videoSearchQuery: `${topic} testing debugging tips tutorial`
    },
    {
      title: `7. Capstone Project: End-to-End ${topic} Build`,
      description: `Synthesize everything you learned into a complete, portfolio-ready ${topic} project.`,
      content: `Congratulations on reaching the final chapter! In this capstone, you will build a complete, production-ready project incorporating all modules of this ${req.duration}-hour curriculum.

### Deliverables Checklist
1. Clean architecture adhering to ${topic} best practices.
2. Verification checks covering critical paths.
3. Clear documentation explaining how to run and maintain your project.`,
      objectives: [
        `Synthesize modular concepts into a complete project`,
        `Write clear documentation and setup instructions`,
        `Demonstrate mastery of ${topic} for ${audience}`
      ],
      exercises: [
        `Build and verify your complete capstone project`,
        `Write a brief retrospective reviewing lessons learned`
      ],
      weight: 1.2,
      videoSearchQuery: `${topic} full project build from scratch`
    }
  ]

  const selected = templates.slice(0, chapterCount).map((tpl, idx) => ({
    ...tpl,
    title: tpl.title.replace(/^\d+\./, `${idx + 1}.`),
  }))

  const totalWeight = selected.reduce((sum, ch) => sum + ch.weight, 0)
  const rawWithDurations: RawChapter[] = selected.map(ch => ({
    title: ch.title,
    description: ch.description,
    content: ch.content,
    objectives: ch.objectives,
    exercises: ch.exercises,
    duration: formatDuration(Math.round((ch.weight / totalWeight) * totalMinutes)),
    videoSearchQuery: ch.videoSearchQuery,
  }))

  return normalizeChapterDurations(rawWithDurations, totalMinutes)
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CourseGenerationRequest

    if (!body || !body.topic || !body.title) {
      return NextResponse.json({ error: 'Missing required course fields' }, { status: 400 })
    }

    const totalHours = Math.max(0.5, Number(body.duration) || 1)
    const totalMinutes = Math.round(totalHours * 60)
    const chapterCount = getTargetChapterCount(totalHours)

    const openaiApiKey = process.env.OPENAI_API_KEY
    let chaptersData: RawChapter[] | null = null

    // Try OpenAI API if key is present
    if (openaiApiKey && !openaiApiKey.includes('YOUR_OPENAI_API_KEY')) {
      try {
        const prompt = `You are a world-class curriculum architect and technical educator.
Create an in-depth, well-paced ${chapterCount}-chapter course on:
- Title: "${body.title}"
- Topic: "${body.topic}"
- Category: "${body.category}"
- Target Audience: "${body.targetAudience || 'learners'}"
- Difficulty: "${body.difficulty || 'beginner'}"
- Total Estimated Course Duration: ${totalHours} hours (${totalMinutes} minutes total)

CRITICAL REQUIREMENTS:
1. Return EXACTLY ${chapterCount} chapters.
2. The sum of all chapter "duration" values MUST equal ${totalMinutes} minutes (${totalHours} hours). Format each duration like "45 minutes" or "1h 15m".
3. Each chapter MUST include a "videoSearchQuery" field: a concise, natural 4-to-7-word YouTube search query specifically targeting that chapter's subtopic (NO chapter numbers, NO generic words like "Foundations" or "Capstone"). Every chapter MUST have a distinct "videoSearchQuery" so each chapter gets a different, highly relevant YouTube tutorial.
4. Keep chapter titles specific to "${body.topic}" and ordered progressively from fundamentals to practical application.

Format response ONLY as strict JSON matching this structure:
{
  "chapters": [
    {
      "title": "1. Specific Chapter Title",
      "description": "1-2 sentence overview of what this chapter covers",
      "content": "Detailed, practical learning content with markdown headings, clear explanations, and examples/walk-throughs (at least 250 words).",
      "objectives": ["Objective 1", "Objective 2", "Objective 3"],
      "exercises": ["Hands-on task 1", "Hands-on task 2"],
      "duration": "${Math.round(totalMinutes / chapterCount)} minutes",
      "videoSearchQuery": "${body.topic} specific subtopic tutorial"
    }
  ]
}`

        const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openaiApiKey}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              { role: 'system', content: 'You are an expert educational curriculum designer that always returns strict valid JSON.' },
              { role: 'user', content: prompt }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.65,
            max_tokens: 3500
          }),
          signal: AbortSignal.timeout(22000)
        })

        if (aiResponse.ok) {
          const aiJson = await aiResponse.json()
          const rawText = aiJson.choices?.[0]?.message?.content || ''
          const cleanedText = rawText.replace(/```json\n?|\n?```/g, '').trim()
          const parsed = JSON.parse(cleanedText)
          if (Array.isArray(parsed.chapters) && parsed.chapters.length >= 3) {
            chaptersData = normalizeChapterDurations(parsed.chapters, totalMinutes)
          }
        }
      } catch (err) {
        console.warn('OpenAI generation failed or timed out, using enhanced generator:', err)
      }
    }

    // Fallback to deterministic curriculum generator with exact duration scaling
    if (!chaptersData) {
      chaptersData = generateRealisticChapters(body, chapterCount, totalMinutes)
    }

    // Fetch candidate YouTube videos in parallel for each chapter's targeted query
    const candidateLists = await Promise.all(
      chaptersData.map(async (ch) => {
        const cleanSubtopic = cleanChapterTitleForSearch(ch.title)
        const primaryQuery = ch.videoSearchQuery?.trim() || `${body.topic} ${cleanSubtopic} tutorial`
        const primaryIds = await searchYouTubeVideos(primaryQuery, 10)
        if (primaryIds.length >= 3) return primaryIds

        const secondaryQuery = `${body.topic} ${cleanSubtopic} ${body.difficulty || ''}`.trim()
        const secondaryIds = await searchYouTubeVideos(secondaryQuery, 10)
        return Array.from(new Set([...primaryIds, ...secondaryIds]))
      })
    )

    // Assign a unique, never-repeated YouTube video to every chapter
    const usedVideoIds = new Set<string>()
    const fallbackPool = [
      'rfscVS0vtbw',
      'PkZNo7MFNFg',
      'SqcY0GlETPk',
      'zOjov-2OZ0E',
      'kqtD5dpn9C8',
      'bMknfKXIFA8',
      'W6NZfCO5SIk',
    ]

    const chaptersWithVideos: Chapter[] = []
    for (let index = 0; index < chaptersData.length; index++) {
      const ch = chaptersData[index]
      const candidates = candidateLists[index] || []

      let pickedId = candidates.find(id => !usedVideoIds.has(id))

      // If all candidates were already used by earlier chapters, try a broader distinct query
      if (!pickedId) {
        const cleanSubtopic = cleanChapterTitleForSearch(ch.title)
        const extraIds = await searchYouTubeVideos(`${body.topic} ${cleanSubtopic} course lesson ${index + 1}`, 10)
        pickedId = extraIds.find(id => !usedVideoIds.has(id))
      }

      // Final unique fallback from pool
      if (!pickedId) {
        pickedId = fallbackPool.find(id => !usedVideoIds.has(id)) || fallbackPool[index % fallbackPool.length]
      }

      usedVideoIds.add(pickedId)

      chaptersWithVideos.push({
        id: `ch_${Date.now()}_${index}`,
        title: ch.title,
        description: ch.description,
        content: ch.content,
        objectives: ch.objectives || [],
        exercises: ch.exercises || [],
        duration: ch.duration || formatDuration(Math.round(totalMinutes / chaptersData.length)),
        order: index + 1,
        courseId: '',
        videoUrl: `https://www.youtube.com/watch?v=${pickedId}`
      })
    }

    const courseId = `course_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`

    // Choose topic-matching high-resolution Unsplash photo
    const imageKeywords: Record<string, string> = {
      programming: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&h=500&fit=crop&q=80',
      javascript: 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?w=800&h=500&fit=crop&q=80',
      python: 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=800&h=500&fit=crop&q=80',
      react: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&h=500&fit=crop&q=80',
      ai: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=800&h=500&fit=crop&q=80',
      design: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&h=500&fit=crop&q=80',
      business: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=500&fit=crop&q=80',
      marketing: 'https://images.unsplash.com/photo-1533750349088-cd871a92f312?w=800&h=500&fit=crop&q=80',
    }

    const tLower = (body.topic + ' ' + body.category).toLowerCase()
    let imageUrl = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&h=500&fit=crop&q=80'
    for (const [key, url] of Object.entries(imageKeywords)) {
      if (tLower.includes(key)) {
        imageUrl = url
        break
      }
    }

    const finalCourse: Course = {
      id: courseId,
      title: body.title,
      description: body.description,
      category: body.category,
      topic: body.topic,
      targetAudience: body.targetAudience,
      difficulty: body.difficulty,
      duration: totalHours,
      imageUrl,
      chapters: chaptersWithVideos.map(c => ({ ...c, courseId })),
      createdAt: new Date(),
      updatedAt: new Date(),
      userId: 'creator'
    }

    return NextResponse.json({ course: finalCourse })
  } catch (err: unknown) {
    console.error('Course creation error:', err)
    const message = err instanceof Error ? err.message : 'Failed to generate course'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
