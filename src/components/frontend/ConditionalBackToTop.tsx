"use client"

import { usePathname } from "next/navigation"
import { BackToTopButton } from "@/components/frontend/BackToTopButton"

/** 与 `works/design`、`works/development` 列表页区分，仅作品详情显示 */
const WORKS_LIST_SEGMENTS = new Set(["design", "development"])

function shouldShowBackToTop(pathname: string | null): boolean {
  if (!pathname) return false
  const p = pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname
  if (p === "/" || p === "/about") return true
  const work = p.match(/^\/works\/([^/]+)$/)
  if (work && !WORKS_LIST_SEGMENTS.has(work[1])) return true
  if (/^\/blog\/[^/]+$/.test(p)) return true
  return false
}

/** 仅在首页、作品详情、知识分享详情、关于我显示 */
export function ConditionalBackToTop() {
  const pathname = usePathname()
  if (!shouldShowBackToTop(pathname)) return null
  return (
    <BackToTopButton className="right-4 bottom-24 sm:right-6 lg:bottom-8 lg:right-8" />
  )
}
