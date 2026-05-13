"use client"
/** 前台布局客户端：侧栏宽度、主题、设置 Provider、底部导航、滚动进度。 */
import { useState, useCallback, useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { BottomNav } from "@/components/frontend/bottom-nav"
import { MagazineSidebar } from "@/components/frontend/MagazineSidebar"
import { ScrollProgress } from "@/components/ui/ScrollProgress"
import { CustomCursor } from "@/components/ui/CustomCursor"
import { ThemeProvider } from "@/components/theme-provider"
import { ThemeColorProvider } from "@/components/ThemeColorProvider"
import { FrontendSettingsProvider } from "@/contexts/FrontendSettingsContext"
import { ConditionalBackToTop } from "@/components/frontend/ConditionalBackToTop"
import type { FrontendSettings } from "@/lib/settings-server"

const STORAGE_KEY = "frontend-sidebar-width"
const MIN_WIDTH = 160
const MAX_WIDTH = 320
const DEFAULT_WIDTH = 200
const EMBED_MEDIA_RE = /(youtube\.com\/embed|player\.bilibili\.com|vimeo\.com\/video)/i

function stopAllMediaPlayback(blankEmbeds = false) {
  if (typeof document === "undefined") return

  document.querySelectorAll("video, audio").forEach((node) => {
    const media = node as HTMLMediaElement
    try {
      media.pause()
    } catch {
      // ignore
    }
  })

  document.querySelectorAll("iframe").forEach((node) => {
    const frame = node as HTMLIFrameElement
    const src = frame.getAttribute("src") || ""
    const allow = frame.getAttribute("allow") || ""
    if (!src || (!EMBED_MEDIA_RE.test(src) && !allow.includes("autoplay"))) return

    try {
      frame.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func: "pauseVideo", args: "" }),
        "*",
      )
      frame.contentWindow?.postMessage({ method: "pause" }, "*")
    } catch {
      // ignore
    }

    if (blankEmbeds) {
      try {
        frame.src = "about:blank"
      } catch {
        // ignore
      }
    }
  })
}

export default function FrontendLayoutClient({
  initial,
  children,
}: {
  initial: FrontendSettings
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_WIDTH)
  const [isDragging, setIsDragging] = useState(false)
  const dragRef = useRef(false)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const w = parseInt(stored, 10)
      if (w >= MIN_WIDTH && w <= MAX_WIDTH) setSidebarWidth(w)
    }
  }, [])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    dragRef.current = true
    setIsDragging(true)

    const handleMouseMove = (ev: MouseEvent) => {
      if (!dragRef.current) return
      const newWidth = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, ev.clientX))
      setSidebarWidth(newWidth)
    }

    const handleMouseUp = () => {
      dragRef.current = false
      setIsDragging(false)
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
    }

    document.body.style.cursor = "col-resize"
    document.body.style.userSelect = "none"
    document.addEventListener("mousemove", handleMouseMove)
    document.addEventListener("mouseup", handleMouseUp)
  }, [])

  useEffect(() => {
    if (!isDragging) {
      localStorage.setItem(STORAGE_KEY, String(sidebarWidth))
    }
  }, [isDragging, sidebarWidth])

  useEffect(() => {
    const handleNavigationStart = (event: MouseEvent) => {
      const target = event.target as Element | null
      const link = target?.closest("a[href]") as HTMLAnchorElement | null
      if (!link || link.target === "_blank" || event.defaultPrevented) return

      const href = link.getAttribute("href")
      if (!href || href.startsWith("#")) return

      const nextUrl = new URL(href, window.location.href)
      const currentUrl = new URL(window.location.href)
      if (nextUrl.origin !== currentUrl.origin) return
      if (
        nextUrl.pathname === currentUrl.pathname &&
        nextUrl.search === currentUrl.search &&
        nextUrl.hash === currentUrl.hash
      ) return

      stopAllMediaPlayback(true)
    }

    const handlePageHide = () => stopAllMediaPlayback(true)
    const handlePopState = () => stopAllMediaPlayback(true)

    document.addEventListener("click", handleNavigationStart, true)
    window.addEventListener("pagehide", handlePageHide)
    window.addEventListener("popstate", handlePopState)
    return () => {
      document.removeEventListener("click", handleNavigationStart, true)
      window.removeEventListener("pagehide", handlePageHide)
      window.removeEventListener("popstate", handlePopState)
    }
  }, [])

  // 返回或重新进入页面时，确保标记为 autoplay 的视频会恢复自动播放。
  useEffect(() => {
    const playAutoplayVideos = () => {
      if (typeof document === "undefined") return
      const videos = document.querySelectorAll("video[autoplay]")
      videos.forEach((node) => {
        const video = node as HTMLVideoElement
        if (!video.muted) video.muted = true
        void video.play().catch(() => {
          // 浏览器策略拒绝时静默，避免控制台噪音
        })
      })
    }

    // 路由完成后下一帧尝试播放，确保新 DOM 已挂载。
    const id = requestAnimationFrame(playAutoplayVideos)
    const handlePageShow = () => playAutoplayVideos()
    window.addEventListener("pageshow", handlePageShow)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener("pageshow", handlePageShow)
    }
  }, [pathname])

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      storageKey="frontend-theme"
      enableSystem
      disableTransitionOnChange
    >
      <ThemeColorProvider initial={initial.theme}>
      <FrontendSettingsProvider initial={initial}>
        <div className="relative min-h-screen bg-[#ffffff] dark:bg-background transition-colors duration-300">
          <ScrollProgress />
          <CustomCursor />
          {!pathname?.startsWith("/design-docs") && (
            <div className="fixed inset-0 pointer-events-none z-0">
              <div className="absolute inset-0 grid-bg opacity-20 z-0" />
            </div>
          )}
          <MagazineSidebar width={sidebarWidth} />
          {/* Drag handle — desktop only */}
          <div
            className={cn(
              "hidden lg:block fixed top-0 bottom-0 z-50 w-1 cursor-col-resize transition-colors",
              isDragging ? "bg-primary/30" : "hover:bg-primary/20"
            )}
            style={{ left: sidebarWidth - 2 }}
            onMouseDown={handleMouseDown}
          />
          <main
            className="relative z-10"
            style={{
              marginLeft: undefined,
              transition: isDragging ? "none" : "margin-left 200ms",
            }}
          >
            {/* lg breakpoint: use sidebar width as margin */}
            <style>{`@media (min-width: 1024px) { .frontend-main-with-sidebar { margin-left: ${sidebarWidth}px; } }`}</style>
            <div className="frontend-main-with-sidebar min-w-0 overflow-x-hidden">
              {children}
            </div>
          </main>
          <div className="lg:hidden">
            <BottomNav />
          </div>
          <ConditionalBackToTop />
        </div>
      </FrontendSettingsProvider>
      </ThemeColorProvider>
    </ThemeProvider>
  )
}
