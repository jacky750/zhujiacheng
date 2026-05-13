/**
 * GET: 设计文档列表（前台公开）。
 * POST: multipart 上传文件并写入记录（需管理员）。
 */
import { NextRequest, NextResponse } from "next/server"
import { randomUUID } from "crypto"
import { requireAdmin } from "@/lib/require-admin"
import prisma from "@/lib/prisma"
import { saveFile, deleteFile } from "@/lib/media-storage"

export const dynamic = "force-dynamic"
/** 使用 Node 运行时，确保 fs / sharp / Prisma 与 FormData 中的 Blob 行为一致 */
export const runtime = "nodejs"
export const maxDuration = 120

const ALLOWED_EXT =
  /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|jpg|jpeg|png|gif|webp|bmp|svg|avif)$/i

function isAllowedDocumentName(name: string): boolean {
  return ALLOWED_EXT.test(name.toLowerCase())
}

function isBlobLike(v: unknown): v is Blob {
  return (
    typeof v === "object" &&
    v !== null &&
    typeof (v as Blob).arrayBuffer === "function"
  )
}

function sliceDb(s: string, max: number): string {
  const t = s.trim()
  if (t.length <= max) return t
  return t.slice(0, max)
}

export async function GET() {
  try {
    const list = await prisma.designDocument.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        author: true,
        fileUrl: true,
        fileName: true,
        createdAt: true,
      },
    })
    return NextResponse.json(list, {
      headers: { "Cache-Control": "no-store" },
    })
  } catch (e) {
    console.error("[GET /api/design-docs]", e)
    return NextResponse.json({ error: "请求失败" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const check = await requireAdmin()
  if (!check.authorized) return check.response

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: "无效的请求体" }, { status: 400 })
  }

  const title = String(formData.get("title") ?? "").trim()
  const author = String(formData.get("author") ?? "").trim()
  const rawFile = formData.get("file")

  if (!title) {
    return NextResponse.json({ error: "请填写标题" }, { status: 400 })
  }
  if (!author) {
    return NextResponse.json({ error: "请填写作者" }, { status: 400 })
  }
  // Next.js / Node 下 multipart 可能是 Blob 而非浏览器 File，instanceof File 会误判失败
  if (!isBlobLike(rawFile)) {
    return NextResponse.json({ error: "请选择要上传的文档" }, { status: 400 })
  }

  const displayName =
    typeof (rawFile as File).name === "string" && (rawFile as File).name
      ? (rawFile as File).name
      : "document"

  if (!isAllowedDocumentName(displayName)) {
    return NextResponse.json(
      {
        error:
          "仅支持 PDF、Office 文档与常见图片（.pdf .doc .docx .xls .xlsx .ppt .pptx，以及 .jpg .png .gif .webp .svg 等）",
      },
      { status: 400 },
    )
  }

  const id = randomUUID()
  let savedUrl: string | null = null

  try {
    const buffer = Buffer.from(await rawFile.arrayBuffer())
    const mime =
      typeof (rawFile as File).type === "string" && (rawFile as File).type
        ? (rawFile as File).type
        : "application/octet-stream"

    const saved = await saveFile(buffer, "DESIGN_DOC", id, displayName, mime)
    savedUrl = saved.url

    const doc = await prisma.designDocument.create({
      data: {
        id,
        title: sliceDb(title, 255),
        author: sliceDb(author, 100),
        fileUrl: saved.url,
        fileName: displayName ? sliceDb(displayName, 255) : null,
      },
      select: {
        id: true,
        title: true,
        author: true,
        fileUrl: true,
        fileName: true,
        createdAt: true,
        updatedAt: true,
      },
    })
    return NextResponse.json(doc)
  } catch (e) {
    console.error("[POST /api/design-docs]", e)
    if (savedUrl) {
      try {
        await deleteFile(savedUrl)
      } catch {
        // ignore
      }
    }
    return NextResponse.json({ error: "上传或保存失败，请稍后重试" }, { status: 500 })
  }
}
