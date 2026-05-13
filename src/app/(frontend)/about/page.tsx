"use client"
/** 关于我页面：头像、简介、社交链接、工作/教育/技能等，数据来自后台「关于我」设置。 */
import Link from "next/link"
import Image from "next/image"
import { useState, useEffect } from "react"
import { FadeContent } from "@/components/react-bits"
import { useNavConfig } from "@/hooks/useNavConfig"

import { ALL_SOCIAL_ENTRIES, normalizeSocialUrl, isImageUrl, type SocialLinks } from "@/lib/social-links"
import { HoverPopover } from "@/components/ui/hover-popover"
import { CardDescriptionHtml } from "@/components/frontend/CardDescriptionHtml"
import { EmptyState } from "@/components/frontend/EmptyState"
import { normalizeAboutModules, type AboutModules } from "@/lib/about-types"
import { defaultNav } from "@/lib/nav-config"
import { defaultPageCopy, defaultSiteName } from "@/lib/page-copy"
import { copyTextToClipboard } from "@/lib/copy-to-clipboard"
import { toast } from "sonner"

type Settings = {
  siteName?: string
  avatar?: string | null
  socialLinks?: SocialLinks | null
  about?: AboutModules | null
}

export default function AboutPage() {
  const { nav, pageCopy, siteName } = useNavConfig()
  const sectionLabel = nav.about ?? defaultNav.about ?? ""
  const sectionDesc = pageCopy.aboutDesc ?? defaultPageCopy.aboutDesc ?? ""
  const [settings, setSettings] = useState<Settings | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => setSettings(data))
      .catch(() => setSettings(null))
      .finally(() => setLoading(false))
  }, [])

  const aboutModules = normalizeAboutModules(settings?.about)
  const intro = aboutModules.intro ?? ""
  const workExperience = aboutModules.workExperience ?? []
  const education = aboutModules.education ?? []
  const skills = aboutModules.skills ?? []
  const profileCard = aboutModules.profileCard
  const studioName = profileCard?.studioName?.trim()
  const personalName = profileCard?.personalName?.trim()
  const personalTitle = profileCard?.personalTitle?.trim()
  const resumeUrl = profileCard?.resumeUrl?.trim() || "/resume.pdf"
  const displayStudioName = studioName || settings?.siteName || defaultSiteName
  const hasAnyModule =
    intro.length > 0 ||
    workExperience.length > 0 ||
    education.length > 0 ||
    skills.length > 0
  const avatar = settings?.avatar ?? ""
  const links = settings?.socialLinks ?? {}

  if (loading) {
    return (
      <div className="min-h-screen px-6 md:px-12 lg:px-16 py-12 flex items-center justify-center text-muted-foreground">
        加载中…
      </div>
    )
  }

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
        <div className="mb-12">
          <h1 className="font-serif text-[38px] font-bold text-foreground tracking-tight leading-tight mb-3">
            {sectionLabel}
          </h1>
          {sectionDesc && (
            <p className="text-muted-foreground text-base">{sectionDesc}</p>
          )}
        </div>
      </FadeContent>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
        <FadeContent className="lg:col-span-4" delay={0.2}>
          <div className="lg:sticky lg:top-12">
            <div className="mb-6">
              <div className="w-full aspect-[4/5] max-w-[280px] rounded-2xl bg-accent border border-border overflow-hidden">
                {avatar ? (
                  <Image
                    src={avatar}
                    alt={displayStudioName}
                    width={280}
                    height={350}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                    <i className="ri-user-line text-6xl" />
                  </div>
                )}
              </div>
            </div>

            <h2 className="text-xl font-bold text-foreground mb-2">
              {displayStudioName}
            </h2>
            {(personalName || personalTitle) ? (
              <div className="flex flex-wrap gap-2 mb-4">
                {personalName ? (
                  <span className="inline-flex items-center rounded-full border border-border bg-accent/50 px-3 py-1 text-xs text-foreground">
                    {personalName}
                  </span>
                ) : null}
                {personalTitle ? (
                  <span className="inline-flex items-center rounded-full border border-border bg-accent/50 px-3 py-1 text-xs text-foreground">
                    {personalTitle}
                  </span>
                ) : null}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-3">
              {ALL_SOCIAL_ENTRIES.map(({ key, icon, label, type }) => {
                const value = links[key]
                if (!value?.trim()) return null

                if (type === "text") {
                  const trimmed = value.trim()
                  const isImg = isImageUrl(trimmed)
                  return (
                    <HoverPopover
                      key={key}
                      content={
                        isImg ? (
                          <div className="flex flex-col items-center gap-2">
                            <img src={trimmed} alt={`${label}二维码`} className="w-36 h-36 rounded-lg object-contain" />
                            <span className="text-xs text-muted-foreground">{label}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <i className={`${icon} text-base text-muted-foreground`} />
                            <span className="text-sm text-foreground font-medium">{trimmed}</span>
                            <button
                              type="button"
                              className="ml-1 p-1 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                              title="复制"
                              onClick={async (e) => {
                                e.stopPropagation()
                                const ok = await copyTextToClipboard(trimmed)
                                if (ok) toast.success("已复制")
                                else toast.error("复制失败，请手动复制")
                              }}
                            >
                              <i className="ri-file-copy-line text-sm" />
                            </button>
                          </div>
                        )
                      }
                    >
                      <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-default">
                        {label}
                      </span>
                    </HoverPopover>
                  )
                }

                return (
                  <a
                    key={key}
                    href={normalizeSocialUrl(value)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {label}
                  </a>
                )
              })}
            </div>
            <div className="mt-[36px] flex w-full max-w-[280px] flex-col gap-3">
              <a
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 rounded-2xl bg-muted text-muted-foreground font-medium flex items-center justify-center gap-2 text-sm hover:text-foreground hover:bg-accent transition-colors"
              >
                <i className="ri-eye-line" />
                查看简历
              </a>
              <a
                href={resumeUrl}
                download
                className="w-full py-3 rounded-2xl bg-muted text-muted-foreground font-medium flex items-center justify-center gap-2 text-sm hover:text-foreground hover:bg-accent transition-colors"
              >
                <i className="ri-download-2-line" />
                下载简历
              </a>
            </div>
          </div>
        </FadeContent>

        <FadeContent className="lg:col-span-8" delay={0.3}>
          <div className="prose prose-neutral dark:prose-invert max-w-none
            prose-p:text-foreground/80 prose-p:leading-relaxed
            prose-headings:font-serif prose-headings:text-foreground
          ">
            {!hasAnyModule ? (
              <EmptyState className="py-6" />
            ) : (
              <div className="space-y-[60px]">
                {intro ? (
                  <section>
                    <CardDescriptionHtml
                      html={intro}
                      lines={false}
                      className="text-foreground/80 leading-relaxed text-[14px]"
                    />
                  </section>
                ) : null}

                {workExperience.length > 0 ? (
                  <section className="not-prose">
                    <h2 className="font-serif text-xl font-bold text-foreground mb-4">
                      {pageCopy.aboutWorkTitle ?? defaultPageCopy.aboutWorkTitle}
                    </h2>
                    <ul className="list-none pl-0">
                      {workExperience.map((item, index) => (
                        <li
                          key={index}
                          className="border-l border-[#F0F2F5] dark:border-border/50 pl-4 py-1 [&:not(:last-child)]:mb-[28px]"
                        >
                          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 items-start">
                            <div className="min-w-0">
                              <div className="font-medium text-foreground">
                                {[item.role, item.company].filter(Boolean).join(" - ")}
                              </div>
                              {item.period ? (
                                <div className="mt-[6px] text-sm text-muted-foreground">
                                  {item.period}
                                </div>
                              ) : null}
                            </div>
                            {(item.logo?.trim() || item.darkLogo?.trim()) ? (
                              <>
                                {item.logo?.trim() ? (
                                  <img
                                    src={item.logo}
                                    alt={`${item.company || item.role || "工作经历"}图片`}
                                    className="mt-0.5 block h-[38px] w-[96px] flex-none object-contain object-right dark:hidden"
                                  />
                                ) : null}
                                {item.darkLogo?.trim() ? (
                                  <img
                                    src={item.darkLogo}
                                    alt={`${item.company || item.role || "工作经历"}暗色图片`}
                                    className="mt-0.5 hidden h-[38px] w-[96px] flex-none object-contain object-right dark:block"
                                  />
                                ) : item.logo?.trim() ? (
                                  <img
                                    src={item.logo}
                                    alt={`${item.company || item.role || "工作经历"}图片`}
                                    className="mt-0.5 hidden h-[38px] w-[96px] flex-none object-contain object-right dark:block"
                                  />
                                ) : null}
                              </>
                            ) : null}
                          </div>
                          {item.description ? (
                            <CardDescriptionHtml
                              html={item.description}
                              lines={false}
                              className="mt-[10px] text-foreground/80 text-sm leading-relaxed"
                            />
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {education.length > 0 ? (
                  <section>
                    <h2 className="font-serif text-xl font-bold text-foreground mb-4">
                      {pageCopy.aboutEducationTitle ?? defaultPageCopy.aboutEducationTitle}
                    </h2>
                    <ul className="list-none pl-0">
                      {education.map((item, index) => (
                        <li
                          key={index}
                          className="border-l border-[#F0F2F5] dark:border-border/50 pl-4 py-1 [&:not(:last-child)]:mb-[28px]"
                        >
                          <div className="font-medium text-foreground">
                            {[item.school, item.degree].filter(Boolean).join(" - ")}
                          </div>
                          {item.period ? (
                            <div className="text-sm text-muted-foreground">
                              {item.period}
                            </div>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {skills.length > 0 ? (
                  <section>
                    <h2 className="font-serif text-xl font-bold text-foreground mb-4">
                      {pageCopy.aboutSkillsTitle ?? defaultPageCopy.aboutSkillsTitle}
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {skills.map((item, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-accent/50 px-3 py-1 text-sm text-foreground"
                        >
                          {item.name}
                          {item.level ? (
                            <span className="text-muted-foreground text-xs">
                              {item.level}
                            </span>
                          ) : null}
                        </span>
                      ))}
                    </div>
                  </section>
                ) : null}
              </div>
            )}
          </div>
        </FadeContent>
      </div>
    </div>
  )
}
