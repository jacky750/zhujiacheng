#!/usr/bin/env node
/**
 * 打印本机局域网可访问的 http 地址（默认端口 3000）。
 * 用法：node scripts/print-lan-url.mjs [端口]
 */
import os from "node:os"

const port = process.argv[2] ?? process.env.PORT ?? "3000"
const skipName = /^(lo|docker|br-|veth|virbr)/i

const nets = os.networkInterfaces()
const urls = []

for (const [name, addrs] of Object.entries(nets)) {
  if (!addrs || skipName.test(name)) continue
  for (const a of addrs) {
    if (a.internal) continue
    if (a.family !== "IPv4" && a.family !== 4) continue
    urls.push(`http://${a.address}:${port}`)
  }
}

if (urls.length === 0) {
  for (const [, addrs] of Object.entries(nets)) {
    if (!addrs) continue
    for (const a of addrs) {
      if (a.internal) continue
      if (a.family !== "IPv4" && a.family !== 4) continue
      urls.push(`http://${a.address}:${port}`)
    }
  }
}

const unique = [...new Set(urls)]
if (unique.length === 0) {
  console.error("未找到可用的局域网 IPv4 地址。")
  process.exit(1)
}

for (const u of unique) console.log(u)
