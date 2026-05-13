import { NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/require-admin"
import prisma from "@/lib/prisma"
import { deleteFile } from "@/lib/media-storage"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const check = await requireAdmin()
  if (!check.authorized) return check.response

  const { id } = await params
  if (!id) {
    return NextResponse.json({ error: "缺少 id" }, { status: 400 })
  }

  const doc = await prisma.designDocument.findUnique({ where: { id } })
  if (!doc) {
    return NextResponse.json({ error: "记录不存在" }, { status: 404 })
  }

  try {
    await deleteFile(doc.fileUrl)
    await prisma.designDocument.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error("[DELETE /api/design-docs/[id]]", e)
    return NextResponse.json({ error: "删除失败" }, { status: 500 })
  }
}
