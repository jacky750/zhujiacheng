"use client"
import Link from "next/link"
import { useEffect, useState } from "react"
import { FadeContent } from "@/components/react-bits"
import { EmptyState } from "@/components/frontend/EmptyState"
import { useNavConfig } from "@/hooks/useNavConfig"
import { defaultNav } from "@/lib/nav-config"
import { defaultSiteName } from "@/lib/page-copy"

type DesignDocApi = {
  id: string
  title: string
  author: string
  fileUrl: string
  fileName: string | null
  createdAt: string
}

function DesignDocListIcon() {
  return (
    <svg
      viewBox="0 0 1024 1024"
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 w-7 shrink-0"
      aria-hidden
    >
      <path
        d="M614.4 136.533333c32.221867 0 62.600533 15.189333 81.92 40.96l102.4 136.533334A102.4 102.4 0 0 1 819.2 375.466667v409.6a102.4 102.4 0 0 1-102.4 102.4H273.066667a102.4 102.4 0 0 1-102.4-102.4V238.933333a102.4 102.4 0 0 1 102.4-102.4h341.333333zM298.666667 631.466667a25.6 25.6 0 0 0 0 51.2h187.733333a25.6 25.6 0 0 0 0-51.2h-187.733333z m0-119.466667a25.6 25.6 0 0 0 0 51.2h324.266666a25.6 25.6 0 0 0 0-51.2h-324.266666z m0-119.466667a25.6 25.6 0 0 0 0 51.2h324.266666a25.6 25.6 0 0 0 0-51.2h-324.266666z"
        fill="#24B250"
      />
    </svg>
  )
}

/** 与后台记录一致：使用服务端写入的 `createdAt`（上传时间）。 */
function formatDocListDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const now = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  if (y === now.getFullYear()) {
    const h = String(d.getHours()).padStart(2, "0")
    const min = String(d.getMinutes()).padStart(2, "0")
    return `${m}-${day} ${h}:${min}`
  }
  return `${y}-${m}-${day}`
}

export default function DesignDocsPage() {
  const { nav, siteName } = useNavConfig()
  const sectionLabel = nav.designDocs ?? defaultNav.designDocs ?? "设计文档"
  const [list, setList] = useState<DesignDocApi[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/design-docs", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen px-6 md:px-12 lg:px-16 py-12 pb-28 lg:pb-16">
      <FadeContent>
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-10">
          <Link href="/" className="hover:text-foreground transition-colors flex items-center gap-1">
            <i className="ri-home-4-line" /> {siteName || defaultSiteName}
          </Link>
          <i className="ri-arrow-right-s-line text-muted-foreground/40" />
          <span className="text-foreground">{sectionLabel}</span>
        </nav>
      </FadeContent>

      <FadeContent delay={0.1}>
        <div className="mb-8">
          <h1 className="font-serif text-[38px] font-bold text-foreground tracking-tight leading-tight mb-3">
            {sectionLabel}
          </h1>
          <p className="text-muted-foreground text-base">
            一些工作中的项目文档以及部分工作流程
          </p>
        </div>
      </FadeContent>

      {loading ? (
        <FadeContent delay={0.2}>
          <div className="py-16 text-center text-sm text-muted-foreground">加载中…</div>
        </FadeContent>
      ) : list.length === 0 ? (
        <FadeContent delay={0.2}>
          <EmptyState className="py-16" />
        </FadeContent>
      ) : (
        <FadeContent delay={0.2}>
          <ul className="divide-y divide-border/50">
            {list.map((doc) => {
              const rowInner = (
                <>
                  <div className="flex min-w-0 flex-1 items-center gap-[10px]">
                    <DesignDocListIcon />
                    <span className="min-w-0 flex-1 cursor-pointer text-sm font-normal text-foreground truncate transition-colors hover:text-[#24B250]">
                      {doc.title}
                    </span>
                  </div>

                  <span className="hidden md:block text-xs text-muted-foreground truncate max-w-[45%]">
                    {doc.author}
                  </span>

                  <span className="text-xs text-muted-foreground tabular-nums shrink-0 w-[96px] text-right">
                    {formatDocListDate(doc.createdAt)}
                  </span>
                </>
              )

              return (
                <li key={doc.id}>
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 md:gap-6 py-3.5 px-2 -mx-2 rounded-lg transition-colors hover:bg-accent/40"
                  >
                    {rowInner}
                  </a>
                </li>
              )
            })}
          </ul>
        </FadeContent>
      )}
    </div>
  )
}
