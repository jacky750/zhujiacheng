"use client"
/**
 * 悬浮触发的 Popover：
 * - 桌面端：鼠标悬浮显示，移出隐藏，trigger 与 content 间移动保持显示。
 * - 移动端：点击切换显示/隐藏，点击外部区域关闭。
 *
 * Radix Popover 在 Root 内用 useId 生成 contentId；若 SSR 与客户端首次渲染时
 * 树上其它 useId 消费顺序不一致，会触发 aria-controls 水合不匹配。水合完成后再
 * 挂载 Popover 可避免该问题。
 */
import * as React from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export function HoverPopover({
  children,
  content,
  side = "top",
  align = "center",
}: {
  children: React.ReactNode
  content: React.ReactNode
  side?: "top" | "bottom" | "left" | "right"
  align?: "start" | "center" | "end"
}) {
  const [mounted, setMounted] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout>>(null)
  const touchedRef = React.useRef(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const handleEnter = React.useCallback(() => {
    if (touchedRef.current) return
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setOpen(true)
  }, [])

  const handleLeave = React.useCallback(() => {
    if (touchedRef.current) return
    timeoutRef.current = setTimeout(() => setOpen(false), 150)
  }, [])

  /** 移动端：touchEnd 切换开关，阻止后续模拟鼠标事件 */
  const handleTouchEnd = React.useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    touchedRef.current = true
    setOpen((prev) => !prev)
  }, [])

  if (!mounted) {
    return <span className="inline-flex items-center">{children}</span>
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          onTouchEnd={handleTouchEnd}
          onMouseEnter={handleEnter}
          onMouseLeave={handleLeave}
          className="inline-flex items-center"
        >
          {children}
        </span>
      </PopoverTrigger>
      <PopoverContent
        className="w-auto p-3"
        side={side}
        align={align}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
      >
        {content}
      </PopoverContent>
    </Popover>
  )
}
