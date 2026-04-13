import "./home-hero-breath-glow.css"

/**
 * 首页 Hero 顶部弥散：使用 --color-pride-*，与后台「强调色」及 ThemeColorProvider 同步。
 */
export function HomeHeroBreathGlow() {
  return (
    <div className="home-hero-breath-glow" aria-hidden>
      <div className="home-hero-breath-glow__blob home-hero-breath-glow__blob--a" />
      <div className="home-hero-breath-glow__blob home-hero-breath-glow__blob--b" />
      <div className="home-hero-breath-glow__ribbon" />
      <div className="home-hero-breath-glow__fade" />
    </div>
  )
}
