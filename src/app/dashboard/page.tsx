'use client'

import { useState, useEffect } from 'react'
import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { BookOpen, Plus, Sparkles, Layers, ArrowRight, Play, Clock, CheckCircle, Search } from 'lucide-react'
import Link from 'next/link'
import { Course } from '@/types'
import { EnhancedAPIService } from '@/lib/enhanced-api'

export default function DashboardPage() {
  const { user, isLoaded } = useUser()
  const router = useRouter()
  const [courses, setCourses] = useState<Course[]>([])
  const [progressMap, setProgressMap] = useState<Record<string, string[]>>({})
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isLoaded) return
    loadDashboardData(user?.id)
  }, [isLoaded, user?.id])

  const loadDashboardData = async (userId?: string) => {
    try {
      setLoading(true)
      const coursesData = await EnhancedAPIService.getCourses(userId)
      setCourses(coursesData)

      if (typeof window !== 'undefined') {
        const nextProgress: Record<string, string[]> = {}
        for (const c of coursesData) {
          try {
            const saved = localStorage.getItem(`course_progress_${userId || 'guest'}_${c.id}`)
            nextProgress[c.id] = saved ? JSON.parse(saved) : []
          } catch {
            nextProgress[c.id] = []
          }
        }
        setProgressMap(nextProgress)
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const totalModules = courses.reduce((acc, c) => acc + (c.chapters?.length || 0), 0)
  const completedModules = courses.reduce((acc, c) => acc + (progressMap[c.id]?.length || 0), 0)
  const overallPercent = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0

  const filteredCourses = courses.filter((c) => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return (
      c.title.toLowerCase().includes(q) ||
      c.topic.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    )
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[450px]">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-3 border-emerald-500 border-t-transparent"></div>
          <p className="text-sm text-slate-500 font-medium">Loading your learning space...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Modern Gradient Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#060911] via-[#0b1922] to-[#060911] rounded-3xl p-7 md:p-10 text-white shadow-xl border border-teal-900/40">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/20 text-emerald-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> Self-Paced Student Learning Lab
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
              Your Personal Study Hub
            </h1>
            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
              Search any topic you want to master, learn with curated YouTube tutorials, and track your chapter progress at your own pace.
            </p>
          </div>

          <Link href="/dashboard/create">
            <Button size="lg" className="bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-bold rounded-2xl px-6 py-6 shadow-lg shadow-emerald-500/20 whitespace-nowrap">
              <Plus className="mr-2 h-5 w-5" />
              Learn New Topic
            </Button>
          </Link>
        </div>
      </div>

      {/* Student Learning Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Study Paths</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-1">{courses.length}</p>
            </div>
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
              <BookOpen className="w-6 h-6" />
            </div>
          </div>
          <p className="mt-4 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full inline-block">
            Personal Library
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Chapters Completed</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-1">
                {completedModules} <span className="text-base font-semibold text-slate-400">/ {totalModules}</span>
              </p>
            </div>
            <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center">
              <Layers className="w-6 h-6" />
            </div>
          </div>
          <p className="mt-4 text-xs font-medium text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full inline-block">
            Self-Tracked Progress
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Overall Mastery</p>
              <p className="text-3xl font-extrabold text-emerald-600 mt-1">{overallPercent}%</p>
            </div>
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-gradient-to-r from-emerald-500 to-cyan-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Study Mode</p>
              <p className="text-3xl font-extrabold text-cyan-600 mt-1">100% Free</p>
            </div>
            <div className="w-12 h-12 bg-cyan-50 text-cyan-600 rounded-2xl flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
          </div>
          <p className="mt-4 text-xs font-medium text-cyan-700 bg-cyan-50 px-2.5 py-1 rounded-full inline-block">
            Learn On Your Own
          </p>
        </div>
      </div>

      {/* Course List Section with Quick Search */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className="p-6 md:p-8 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Your Learning Paths</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Search your saved topics or pick up where you left off</p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter your courses..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
            </div>
            <Link href="/dashboard/courses">
              <Button variant="ghost" size="sm" className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 font-medium shrink-0">
                View All <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
        </div>

        <div className="p-6 md:p-8">
          {filteredCourses.length === 0 ? (
            <div className="text-center py-14 max-w-md mx-auto space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <BookOpen className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {searchQuery ? `No saved courses match "${searchQuery}"` : 'Start your first self-paced study path'}
              </h3>
              <p className="text-slate-500 text-sm">
                {searchQuery
                  ? 'Generate a personalized AI course on this topic right now and start tracking your progress.'
                  : 'Search any topic—from Python to System Design—and get a structured study plan with videos.'}
              </p>
              <Button
                onClick={() =>
                  router.push(
                    searchQuery
                      ? `/dashboard/create?topic=${encodeURIComponent(searchQuery)}`
                      : '/dashboard/create'
                  )
                }
                className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl shadow-md"
              >
                <Plus className="mr-2 h-4 w-4" />
                {searchQuery ? `Learn "${searchQuery}" Now` : 'Search & Learn a Topic'}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course) => {
                const total = course.chapters?.length || 0
                const done = progressMap[course.id]?.length || 0
                const pct = total > 0 ? Math.round((done / total) * 100) : 0

                return (
                  <div
                    key={course.id}
                    className="group bg-white rounded-2xl border border-slate-200/90 hover:border-emerald-400/70 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[16/9] bg-slate-100 relative overflow-hidden">
                        <img
                          src={course.imageUrl || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&h=500&fit=crop&q=80'}
                          alt={course.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-900/80 text-white backdrop-blur-md">
                          {course.category}
                        </span>
                      </div>

                      <div className="p-5 space-y-2">
                        <h3 className="font-bold text-slate-900 text-lg group-hover:text-emerald-600 transition-colors line-clamp-1">
                          {course.title}
                        </h3>
                        <p className="text-slate-600 text-xs leading-relaxed line-clamp-2">
                          {course.description}
                        </p>
                      </div>
                    </div>

                    <div className="p-5 pt-0 space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-medium">
                          <span className="text-slate-500">Your Progress</span>
                          <span className={pct === 100 ? 'text-emerald-600 font-bold' : 'text-slate-700'}>
                            {done}/{total} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-emerald-500 to-cyan-500 h-full rounded-full transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <span className="flex items-center gap-1 font-medium">
                          <Layers className="w-3.5 h-3.5 text-emerald-500" />
                          {total} Chapters
                        </span>
                        <span className="flex items-center gap-1 font-medium">
                          <Clock className="w-3.5 h-3.5 text-cyan-500" />
                          {course.duration || 1} Hours
                        </span>
                      </div>

                      <Link href={`/dashboard/courses/${course.id}`} className="block">
                        <Button className="w-full bg-slate-900 hover:bg-emerald-600 text-white rounded-xl text-xs font-semibold py-2.5 transition-colors">
                          <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
                          {pct === 100 ? 'Review Course' : done > 0 ? 'Resume Learning' : 'Start Learning'}
                        </Button>
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
