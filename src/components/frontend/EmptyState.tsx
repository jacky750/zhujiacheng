"use client"

import Lottie from "lottie-react"
import emptyStateAnimation from "@/assets/empty-state-animation.json"

type EmptyStateProps = {
  className?: string
}

export function EmptyState({ className }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 ${className ?? ""}`.trim()}>
      <Lottie
        animationData={emptyStateAnimation}
        loop={false}
        autoplay
        className="h-[140px] w-[140px] dark:[filter:grayscale(1)_brightness(0)_invert(1)]"
      />
      <p className="-mt-[10px] text-[14px] leading-none text-muted-foreground">暂无数据</p>
    </div>
  )
}
