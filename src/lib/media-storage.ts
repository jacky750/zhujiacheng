/**
 * 媒体文件存储封装 — 本地磁盘存储。
 * 文件保存在 public/uploads/{entityType}/{entityId}/ 目录下，
 * 由 Next.js / Nginx 静态文件服务直接返回。
 *
 * 图片上传时自动做保真压缩与尺寸限制（GIF 除外），
 * 长边限制 2560px。PNG 保持无损，JPEG/WebP 使用较高质量参数，
 * 避免正文图片点击放大后发糊。
 */
import { writeFile, mkdir, unlink } from "fs/promises"
import path from "path"
import { randomBytes } from "crypto"
import sharp from "sharp"

const UPLOAD_DIR = "public/uploads"

const MAX_DIMENSION = 2560
const JPEG_QUALITY = 92
const WEBP_QUALITY = 92

export type MediaEntityType = "POST" | "WORK_DESIGN" | "WORK_DEVELOPMENT" | "TUTORIAL" | "SETTINGS"

export interface SaveFileResult {
  /** 可直接在 <img src> 中使用的 URL，如 /uploads/POST/abc/xxx.webp */
  url: string
  /** 存储路径 key，如 POST/abc123/xxxx-image.webp */
  key: string
}

/** 保存文件到本地；图片（非 GIF）自动压缩为 WebP 并限制尺寸。 */
export async function saveFile(
  buffer: Buffer,
  entityType: MediaEntityType,
  entityId: string,
  originalName: string,
  mimeType: string
): Promise<SaveFileResult> {
  let finalBuffer = buffer
  let finalExt = getExtension(originalName, mimeType)
  const extLower = finalExt.toLowerCase()
  const isGif = mimeType === "image/gif" || extLower === ".gif"
  const isImage = mimeType.startsWith("image/") || [".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".svg", ".avif"].includes(extLower)

  // 图片保真压缩（GIF 保留原格式以支持动图）
  if (isImage && !isGif) {
    const pipeline = sharp(buffer).resize(MAX_DIMENSION, MAX_DIMENSION, {
      fit: "inside",
      withoutEnlargement: true,
    })

    if (mimeType === "image/png" || extLower === ".png") {
      // PNG 走无损编码，最大程度保留细节和文字边缘锐度。
      finalBuffer = await pipeline
        .png({
          compressionLevel: 9,
          adaptiveFiltering: true,
          palette: false,
        })
        .toBuffer()
      finalExt = ".png"
    } else if (mimeType === "image/jpeg" || mimeType === "image/jpg" || extLower === ".jpg" || extLower === ".jpeg") {
      finalBuffer = await pipeline
        .jpeg({
          quality: JPEG_QUALITY,
          mozjpeg: true,
        })
        .toBuffer()
      finalExt = ".jpg"
    } else if (mimeType === "image/webp" || extLower === ".webp") {
      finalBuffer = await pipeline
        .webp({ quality: WEBP_QUALITY })
        .toBuffer()
      finalExt = ".webp"
    } else {
      // 其他图片类型统一转为高质量 WebP。
      finalBuffer = await pipeline
        .webp({ quality: WEBP_QUALITY })
        .toBuffer()
      finalExt = ".webp"
    }
  }

  const safeName = sanitizeFileName(originalName) || "file"
  const nameWithoutExt = safeName.replace(/\.[^.]+$/, "")
  const baseName = `${randomBytes(8).toString("hex")}-${nameWithoutExt}`
  const fileName = `${baseName}${finalExt}`
  const key = `${entityType}/${entityId}/${fileName}`

  const absolutePath = path.join(process.cwd(), UPLOAD_DIR, key)
  const dir = path.dirname(absolutePath)
  await mkdir(dir, { recursive: true })
  await writeFile(absolutePath, finalBuffer, { flag: "wx" })

  const url = `/uploads/${key.replace(/\\/g, "/")}`
  return { url, key }
}

/** 根据 URL 删除本地上传文件；非 /uploads/ 或文件不存在时静默忽略。 */
export async function deleteFile(url: string): Promise<void> {
  if (!url || !url.startsWith("/uploads/")) return
  try {
    const relativePath = url.replace(/^\/uploads\//, "")
    const absolutePath = path.join(process.cwd(), UPLOAD_DIR, relativePath)
    await unlink(absolutePath)
  } catch {
    // ignore
  }
}

function getExtension(originalName: string, mimeType: string): string {
  const fromName = path.extname(originalName)
  if (fromName) return fromName
  const mimeToExt: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
  }
  return mimeToExt[mimeType] ?? ""
}

function sanitizeFileName(name: string): string {
  return name
    .replace(/[^\w\u4e00-\u9fa5.-]/g, "_")
    .slice(0, 80)
}

export function getMediaTypeFromMime(mime: string): "image" | "video" | "file" {
  if (mime.startsWith("image/")) return "image"
  if (mime.startsWith("video/")) return "video"
  return "file"
}

export const saveFileToLocal = saveFile
