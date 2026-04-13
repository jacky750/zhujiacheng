"use client"
/** BlockNote 富文本编辑器：工具栏、媒体上传、主题随系统。 */
import { useCallback, useEffect, useMemo, useState } from "react"
import { useTheme } from "next-themes"
import { createPortal } from "react-dom"
import {
  useCreateBlockNote,
  SideMenuController,
  AddBlockButton,
  SideMenu,
  SuggestionMenuController,
  getDefaultReactSlashMenuItems,
} from "@blocknote/react"
import { BlockNoteView } from "@blocknote/shadcn"
import {
  BlockNoteSchema,
  createStyleSpec,
  defaultStyleSpecs,
  type Block,
  type PartialBlock,
} from "@blocknote/core"
import { filterSuggestionItems } from "@blocknote/core/extensions"
import { zh } from "@blocknote/core/locales"
import type { MediaEntityType } from "@/lib/media-storage"
import { Button } from "@/components/ui/button"
import { StaticFormattingToolbar } from "./StaticFormattingToolbar"
import { toast } from "sonner"

import "@blocknote/core/fonts/inter.css"
import "@blocknote/shadcn/style.css"

/** 侧边栏：只保留 "+" 添加按钮，不含拖拽手柄 */
function AddOnlySideMenu() {
  return (
    <SideMenu>
      <AddBlockButton />
    </SideMenu>
  )
}

export interface BlockNoteEditorProps {
  value: Block[] | null
  onChange: (blocks: Block[]) => void
  placeholder?: string
  minHeight?: string
  entityType?: MediaEntityType
  entityId?: string
  enableBatchImageUpload?: boolean
  enableVideoUpload?: boolean
  enableTypographyControls?: boolean
  useArticleDefaultTypography?: boolean
}

const HIDDEN_SLASH_MENU_KEYS = new Set([
  "code_block",
  "table",
  "video",
  "audio",
  "file",
])

const fontSizeStyle = createStyleSpec(
  { type: "fontSize", propSchema: "string" },
  {
    render: (value) => {
      const el = document.createElement("span")
      if (value) el.style.fontSize = value
      return { dom: el, contentDOM: el }
    },
    parse: (element) => element.style.fontSize || undefined,
  },
)

const lineHeightStyle = createStyleSpec(
  { type: "lineHeight", propSchema: "string" },
  {
    render: (value) => {
      const el = document.createElement("span")
      if (value) el.style.lineHeight = value
      return { dom: el, contentDOM: el }
    },
    parse: (element) => element.style.lineHeight || undefined,
  },
)

function createUploadFile(entityType?: MediaEntityType, entityId?: string) {
  return async (file: File): Promise<string> => {
    if (entityType && entityId) {
      const formData = new FormData()
      formData.set("file", file)
      formData.set("entityType", entityType)
      formData.set("entityId", entityId)
      try {
        const res = await fetch("/api/media", {
          method: "POST",
          credentials: "include",
          body: formData,
        })
        const data = await res.json()
        if (data?.url) return data.url
      } catch {
        /* fall through to base64 */
      }
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(new Error("Read failed"))
      reader.readAsDataURL(file)
    })
  }
}

export function BlockNoteEditor({
  value,
  onChange,
  placeholder = "开始写作…",
  minHeight = "640px",
  entityType,
  entityId,
  enableBatchImageUpload = false,
  enableVideoUpload = false,
  enableTypographyControls = false,
  useArticleDefaultTypography = false,
}: BlockNoteEditorProps) {
  const { resolvedTheme } = useTheme()
  const editorTheme = resolvedTheme === "dark" ? "dark" : "light"

  const uploadFile = useMemo(
    () => createUploadFile(entityType, entityId),
    [entityType, entityId],
  )
  const schema = useMemo(
    () =>
      BlockNoteSchema.create({
        styleSpecs: {
          ...defaultStyleSpecs,
          fontSize: fontSizeStyle,
          lineHeight: lineHeightStyle,
        },
      }),
    [],
  )
  const dictionary = useMemo(
    () => ({
      ...zh,
      placeholders: {
        ...zh.placeholders,
        default: placeholder,
      },
    }),
    [placeholder],
  )
  const [zoom, setZoom] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)
  const minZoom = 0.8
  const maxZoom = 1.6
  const zoomStep = 0.1

  const editor = useCreateBlockNote({
    schema,
    initialContent: value && value.length > 0
      ? (value as PartialBlock[])
      : undefined,
    uploadFile,
    dictionary,
  })
  const getSlashMenuItems = useMemo(
    () => async (query: string) => {
      const items = getDefaultReactSlashMenuItems(editor).filter(
        (item) => !HIDDEN_SLASH_MENU_KEYS.has((item as unknown as { key: string }).key),
      )
      return filterSuggestionItems(items, query)
    },
    [editor],
  )

  useEffect(() => {
    if (typeof document === "undefined") return
    document.body.style.overflow = fullscreen ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [fullscreen])

  const zoomPercent = Math.round(zoom * 100)
  const scaledWidth = `${100 / zoom}%`

  const handleBatchImageUpload = useCallback(() => {
    if (!enableBatchImageUpload) return
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/*"
    input.multiple = true
    input.onchange = async () => {
      const files = Array.from(input.files ?? []).filter((f) => f.type.startsWith("image/"))
      if (files.length === 0) return
      let success = 0
      let failed = 0
      try {
        editor.focus()
        let anchorId: string | undefined
        try {
          anchorId = editor.getTextCursorPosition().block.id
        } catch {
          const last = editor.document[editor.document.length - 1]
          anchorId = last?.id
        }

        for (const file of files) {
          try {
            // Reuse existing uploader: media storage first, then base64 fallback.
            const url = await uploadFile(file)
            if (!url) {
              failed += 1
              continue
            }

            const inserted = editor.insertBlocks(
              [{ type: "image", props: { url } }],
              anchorId ?? editor.document[editor.document.length - 1]?.id ?? "paragraph-0",
              "after",
            )
            if (inserted[0]?.id) {
              anchorId = inserted[0].id
            }
            success += 1
          } catch {
            failed += 1
          }
        }

        if (success > 0 && failed === 0) {
          toast.success(`已插入 ${success} 张图片`)
        } else if (success > 0 && failed > 0) {
          toast.warning(`已插入 ${success} 张图片，${failed} 张失败`)
        } else {
          toast.error("批量上传失败，请稍后重试")
        }
      } catch {
        toast.error("批量上传失败，请稍后重试")
      }
    }
    input.click()
  }, [editor, enableBatchImageUpload, uploadFile])

  const handleVideoUpload = useCallback(() => {
    if (!enableVideoUpload) return
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "video/*"
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      try {
        editor.focus()
        const url = await uploadFile(file)
        if (!url) {
          toast.error("视频上传失败，请稍后重试")
          return
        }

        let anchorId: string | undefined
        try {
          anchorId = editor.getTextCursorPosition().block.id
        } catch {
          const last = editor.document[editor.document.length - 1]
          anchorId = last?.id
        }

        editor.insertBlocks(
          [{ type: "video", props: { url, name: file.name } }],
          anchorId ?? editor.document[editor.document.length - 1]?.id ?? "paragraph-0",
          "after",
        )
        toast.success("视频已插入")
      } catch {
        toast.error("视频上传失败，请稍后重试")
      }
    }
    input.click()
  }, [editor, enableVideoUpload, uploadFile])

  const renderShell = (
    shellClassName: string,
    shellHeight?: string,
  ) => (
    <div
      className={`${shellClassName} flex flex-col`}
      style={shellHeight ? { height: shellHeight } : undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-muted/20 px-3 py-2 shrink-0">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>缩放</span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setZoom((prev) => Math.max(minZoom, +(prev - zoomStep).toFixed(2)))}
              aria-label="缩小编辑器"
            >
              -
            </Button>
            <input
              type="range"
              min={minZoom}
              max={maxZoom}
              step={zoomStep}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              className="h-2 w-28 accent-foreground"
              aria-label="调整编辑器缩放比例"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setZoom((prev) => Math.min(maxZoom, +(prev + zoomStep).toFixed(2)))}
              aria-label="放大编辑器"
            >
              +
            </Button>
          </div>
          <span className="w-12 text-right tabular-nums">{zoomPercent}%</span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setZoom(1)}
          >
            重置
          </Button>
          <Button
            type="button"
            variant={fullscreen ? "default" : "outline"}
            size="sm"
            onClick={() => setFullscreen((prev) => !prev)}
          >
            {fullscreen ? "退出全屏" : "全屏编辑"}
          </Button>
        </div>
      </div>
      <div className="shrink-0">
        <StaticFormattingToolbar
          editor={editor}
          onBatchImageUpload={enableBatchImageUpload ? handleBatchImageUpload : undefined}
          onVideoUpload={enableVideoUpload ? handleVideoUpload : undefined}
          showTypographyControls={enableTypographyControls}
        />
      </div>
      <div className="flex-1 min-h-0 overflow-auto blocknote-scroll">
        <div
          className="origin-top-left"
          style={{
            transform: `scale(${zoom})`,
            width: scaledWidth,
          }}
        >
          <BlockNoteView
            editor={editor}
            onChange={() => onChange(editor.document as Block[])}
            theme={editorTheme}
            formattingToolbar={false}
            sideMenu={false}
            slashMenu={false}
            data-theming-css-variables-demo
          >
            <SideMenuController sideMenu={AddOnlySideMenu} />
            <SuggestionMenuController triggerCharacter="/" getItems={getSlashMenuItems} />
          </BlockNoteView>
        </div>
      </div>
    </div>
  )

  const inlineShell = renderShell(
    `rounded-lg border border-border bg-background overflow-hidden blocknote-wrapper blocknote-shell${
      useArticleDefaultTypography ? " blocknote-article-default-typography" : ""
    }`,
    minHeight,
  )
  const fullscreenShell = renderShell(
    "bg-background overflow-hidden blocknote-wrapper blocknote-shell blocknote-shell-full",
  )

  if (fullscreen && typeof document !== "undefined") {
    return createPortal(
      <div className="blocknote-overlay">
        {fullscreenShell}
      </div>,
      document.body,
    )
  }

  return inlineShell
}
