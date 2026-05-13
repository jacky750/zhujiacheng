"use client"

import Link from "next/link"
import { useEffect, useState, useRef } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

type DesignDocRow = {
  id: string
  title: string
  author: string
  fileUrl: string
  fileName: string | null
  createdAt: string
}

function formatCreatedAt(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  const h = String(d.getHours()).padStart(2, "0")
  const min = String(d.getMinutes()).padStart(2, "0")
  return `${y}-${m}-${day} ${h}:${min}`
}

export default function AdminDesignDocsPage() {
  const [list, setList] = useState<DesignDocRow[]>([])
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState("")
  const [author, setAuthor] = useState("")
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch("/api/design-docs", { cache: "no-store" })
      const data = await res.json().catch(() => [])
      setList(Array.isArray(data) ? data : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 仅挂载时拉取列表
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const file = fileRef.current?.files?.[0]
    if (!title.trim()) {
      toast.error("请填写标题")
      return
    }
    if (!author.trim()) {
      toast.error("请填写作者")
      return
    }
    if (!file) {
      toast.error("请选择要上传的文档")
      return
    }

    const formData = new FormData()
    formData.set("title", title.trim())
    formData.set("author", author.trim())
    formData.set("file", file)

    setSaving(true)
    try {
      const res = await fetch("/api/design-docs", {
        method: "POST",
        credentials: "include",
        body: formData,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error((data.error as string) || "上传失败")
        return
      }
      toast.success("已上传")
      setTitle("")
      setAuthor("")
      if (fileRef.current) fileRef.current.value = ""
      await load()
    } catch {
      toast.error("网络错误")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/design-docs/${id}`, {
        method: "DELETE",
        credentials: "include",
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error((data.error as string) || "删除失败")
        return
      }
      toast.success("已删除")
      setList((prev) => prev.filter((x) => x.id !== id))
    } catch {
      toast.error("网络错误")
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">设计文档</h1>
          <p className="text-muted-foreground mt-1">上传文档并填写标题、作者；前台列表按上传时间展示。</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/design-docs" target="_blank" rel="noopener noreferrer">
            查看前台页面
          </Link>
        </Button>
      </div>

      <Card className="rounded-2xl border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>上传文档</CardTitle>
          <CardDescription>支持 PDF、Word、Excel、PowerPoint，以及 JPG、PNG、GIF、WebP、SVG 等常见图片。</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="doc-title">标题</Label>
              <Input
                id="doc-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="文档标题"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-author">作者</Label>
              <Input
                id="doc-author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="作者名称"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-file">文件</Label>
              <input
                id="doc-file"
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp,.bmp,.svg,.avif,image/*"
                className="flex h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none file:mr-3 file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium dark:bg-input/30"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4 flex gap-2">
              <Button type="submit" disabled={saving}>
                {saving ? "上传中…" : "上传并保存"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>文档列表</CardTitle>
          <CardDescription>按上传时间从新到旧排列。</CardDescription>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 pt-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">加载中…</div>
          ) : list.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">暂无文档，请先上传。</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>标题</TableHead>
                  <TableHead className="hidden md:table-cell">作者</TableHead>
                  <TableHead className="hidden lg:table-cell">文件名</TableHead>
                  <TableHead className="whitespace-nowrap">上传时间</TableHead>
                  <TableHead className="w-[100px] text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="font-medium truncate max-w-[200px] md:max-w-xs">{row.title}</div>
                      <div className="text-xs text-muted-foreground md:hidden mt-0.5">{row.author}</div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{row.author}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <a
                        href={row.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline truncate max-w-[240px] inline-block"
                      >
                        {row.fileName || row.fileUrl.split("/").pop() || "文件"}
                      </a>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm tabular-nums whitespace-nowrap">
                      {formatCreatedAt(row.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={deletingId === row.id}
                        onClick={() => {
                          if (confirm("确定删除该文档？文件将一并删除。")) void handleDelete(row.id)
                        }}
                      >
                        {deletingId === row.id ? "删除中…" : "删除"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
