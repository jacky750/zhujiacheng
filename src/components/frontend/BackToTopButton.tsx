"use client"

import { useCallback, useEffect, useState } from "react"
import { cn } from "@/lib/utils"

const DEFAULT_THRESHOLD = 320

export function BackToTopButton({
  className,
  threshold = DEFAULT_THRESHOLD,
}: {
  className?: string
  threshold?: number
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > threshold)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [threshold])

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [])

  return (
    <button
      type="button"
      aria-label="返回顶部"
      title="返回顶部"
      onClick={scrollToTop}
      className={cn(
        "fixed z-[110] size-11 rounded-full border border-border bg-card/90 text-muted-foreground shadow-md backdrop-blur-sm",
        "flex items-center justify-center",
        "transition-all duration-300 ease-out",
        "hover:-translate-y-0.5 hover:border-border hover:bg-accent hover:text-foreground hover:shadow-lg",
        "active:scale-95 active:translate-y-0",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        visible ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
        className,
      )}
    >
      <i className="ri-arrow-up-line text-xl leading-none" aria-hidden />
    </button>
  )
}
