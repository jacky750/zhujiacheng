"use client"
/**
 * 为 prose 正文区域中的图片添加单击全屏灯箱查看功能。
 * 用法：包裹 dangerouslySetInnerHTML 的容器即可。
 */
import { useState, useCallback, useEffect, useRef } from "react"
import { createPortal } from "react-dom"

interface ProseImageLightboxProps {
  children: React.ReactNode
}

export function ProseImageLightbox({ children }: ProseImageLightboxProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [images, setImages] = useState<string[]>([])
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)

  /** 扫描容器内所有 img，收集 src 并绑定点击 */
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const imgElements = container.querySelectorAll<HTMLImageElement>("img")
    const srcList: string[] = []

    imgElements.forEach((img) => {
      const src = img.getAttribute("src")
      if (!src) return
      srcList.push(src)
      img.style.cursor = "zoom-in"
      img.title = img.title || "单击放大查看"
    })
    setImages(srcList)

    const handleClick = (e: Event) => {
      const target = e.target as HTMLElement
      if (target.tagName !== "IMG") return
      const src = target.getAttribute("src")
      if (!src) return
      const idx = srcList.indexOf(src)
      if (idx === -1) return
      e.preventDefault()
      e.stopPropagation()
      setCurrentIndex(idx)
      setLightboxOpen(true)
    }

    container.addEventListener("click", handleClick)
    return () => container.removeEventListener("click", handleClick)
  }, [])

  /** 让正文里标记为 autoplay 的视频在进入/返回页面时恢复播放 */
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const playAutoplayVideos = () => {
      const videos = container.querySelectorAll<HTMLVideoElement>("video[autoplay]")
      videos.forEach((video) => {
        video.muted = true
        video.playsInline = true
        void video.play().catch(() => {
          // ignore autoplay failures
        })
      })
    }

    // 首帧 + 延迟重试，覆盖返回缓存与慢网资源场景
    const rafId = requestAnimationFrame(playAutoplayVideos)
    const t1 = setTimeout(playAutoplayVideos, 120)
    const t2 = setTimeout(playAutoplayVideos, 500)
    const onPageShow = () => playAutoplayVideos()
    window.addEventListener("pageshow", onPageShow)

    // 正文异步更新时再次尝试播放
    const observer = new MutationObserver(() => playAutoplayVideos())
    observer.observe(container, { childList: true, subtree: true })

    return () => {
      cancelAnimationFrame(rafId)
      clearTimeout(t1)
      clearTimeout(t2)
      window.removeEventListener("pageshow", onPageShow)
      observer.disconnect()
    }
  }, [children])

  const closeLightbox = useCallback(() => setLightboxOpen(false), [])

  const goToPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))
  }, [images.length])

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))
  }, [images.length])

  /** 键盘导航 */
  useEffect(() => {
    if (!lightboxOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox()
      else if (e.key === "ArrowLeft") goToPrev()
      else if (e.key === "ArrowRight") goToNext()
    }
    document.addEventListener("keydown", handleKey)
    return () => document.removeEventListener("keydown", handleKey)
  }, [lightboxOpen, closeLightbox, goToPrev, goToNext])

  /** 禁止全屏时 body 滚动 */
  useEffect(() => {
    if (lightboxOpen) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => { document.body.style.overflow = "" }
  }, [lightboxOpen])

  const lightbox = lightboxOpen && images.length > 0 && (
    <div
      className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center p-4 sm:p-10"
      style={{ overflow: "hidden" }}
      onClick={closeLightbox}
    >
      {/* 关闭 */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          closeLightbox()
        }}
        className="absolute top-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full
          bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
        aria-label="关闭"
      >
        <i className="ri-close-line text-xl" />
      </button>

      {/* 计数器 */}
      {images.length > 1 && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 text-white/70 text-sm font-medium
          bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-full">
          {currentIndex + 1} / {images.length}
        </div>
      )}

      {/* 左箭头 */}
      {images.length > 1 && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); goToPrev() }}
          className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10
            rounded-full bg-white/10 backdrop-blur-sm text-white hover:bg-white/20 transition-colors
            flex items-center justify-center"
        >
          <i className="ri-arrow-left-s-line text-xl" />
        </button>
      )}

      {/* 右箭头 */}
      {images.length > 1 && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); goToNext() }}
          className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10
            rounded-full bg-white/10 backdrop-blur-sm text-white hover:bg-white/20 transition-colors
            flex items-center justify-center"
        >
          <i className="ri-arrow-right-s-line text-xl" />
        </button>
      )}

      {/* 图片 - 点击图片不关闭 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={images[currentIndex]}
        src={images[currentIndex]}
        alt={`图片 ${currentIndex + 1}`}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
        className="select-none"
        draggable={false}
      />
    </div>
  )

  return (
    <>
      <div ref={containerRef}>{children}</div>
      {typeof document !== "undefined" && lightbox && createPortal(lightbox, document.body)}
    </>
  )
}
