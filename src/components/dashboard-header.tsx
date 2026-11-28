'use client'

import { useEffect, useRef, useState } from 'react'
import { useUser, UserButton } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Bell, Search, CheckCheck, BookOpen, Sparkles } from 'lucide-react'
import { EnhancedAPIService } from '@/lib/enhanced-api'
import Link from 'next/link'

interface NotificationItem {
  id: string
  title: string
  message: string
  href: string
  read: boolean
}

export default function DashboardHeader() {
  const { user, isLoaded } = useUser()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [isNotifOpen, setIsNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isLoaded) return
    const loadNotifications = async () => {
      try {
        const courses = await EnhancedAPIService.getCourses(user?.id)
        const items: NotificationItem[] = []

        for (const c of courses.slice(0, 3)) {
          let doneCount = 0
          try {
            const saved = localStorage.getItem(`course_progress_${user?.id || 'guest'}_${c.id}`)
            doneCount = saved ? JSON.parse(saved).length : 0
          } catch {
            doneCount = 0
          }
          const total = c.chapters?.length || 0
          items.push({
            id: `course_${c.id}`,
            title: doneCount === total && total > 0 ? `Completed: ${c.title}` : `Study Path: ${c.title}`,
            message: `${doneCount} of ${total} chapters completed`,
            href: `/dashboard/courses/${c.id}`,
            read: false,
          })
        }

        if (items.length === 0) {
          items.push({
            id: 'welcome',
            title: 'Welcome to Your Study Hub',
            message: 'Search any topic to generate your first AI study roadmap.',
            href: '/dashboard/create',
            read: false,
          })
        }

        setNotifications(items)
      } catch {
        setNotifications([])
      }
    }
    loadNotifications()
  }, [isLoaded, user?.id])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const unreadCount = notifications.filter(n => !n.read).length

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = searchQuery.trim()
    if (q) {
      router.push(`/dashboard/create?topic=${encodeURIComponent(q)}`)
      setSearchQuery('')
    }
  }

  return (
    <header className="bg-white shadow-sm border-b sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 gap-4">
          {/* Search Bar */}
          <form onSubmit={handleSearch} className="flex-1 max-w-lg">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any topic to learn..."
                className="block w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-xl leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
            </div>
          </form>

          {/* Right side */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            {/* Notifications */}
            <div className="relative" ref={dropdownRef}>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Notifications"
                onClick={() => setIsNotifOpen(prev => !prev)}
                className="relative"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500" />
                )}
              </Button>

              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">Learning Updates</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-xs font-medium text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.map((item) => (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => {
                          setNotifications(prev => prev.map(n => n.id === item.id ? { ...n, read: true } : n))
                          setIsNotifOpen(false)
                        }}
                        className={`flex items-start gap-3 px-4 py-3 hover:bg-slate-50 transition-colors ${item.read ? 'opacity-70' : 'bg-emerald-50/30'}`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                          {item.id === 'welcome' ? <Sparkles className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 truncate">{item.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{item.message}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Menu */}
            <div className="flex items-center space-x-3">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-gray-900">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-gray-500">{user?.emailAddresses[0]?.emailAddress}</p>
              </div>
              <UserButton afterSignOutUrl="/" />
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
