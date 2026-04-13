import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/require-admin"
import { saveFile } from "@/lib/media-storage"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const check = await requireAdmin()
  if (!check.authorized) return check.response

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: "无效的请求体" }, { status: 400 })
  }

  const file = formData.get("file")
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "请选择简历文件" }, { status: 400 })
  }

  const lowerName = (file.name || "").toLowerCase()
  const isPdf = file.type === "application/pdf" || lowerName.endsWith(".pdf")
  if (!isPdf) {
    return NextResponse.json({ error: "仅支持 PDF 文件" }, { status: 400 })
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    const saved = await saveFile(
      buffer,
      "SETTINGS",
      "about-resume",
      file.name || "resume.pdf",
      "application/pdf",
    )
    return NextResponse.json({
      url: saved.url,
      name: file.name || "resume.pdf",
      size: buffer.length,
    })
  } catch (e) {
    console.error("[POST /api/settings/resume]", e)
    return NextResponse.json({ error: "上传失败，请稍后重试" }, { status: 500 })
  }
}
