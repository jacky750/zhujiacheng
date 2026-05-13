/**
 * 从当前 .env 的 DATABASE_URL 导出全库 SQL 到 data/database-backup.sql，
 * 供他人 clone 后导入，实现与导出方一致的后台数据。
 *
 * 需要本机 PATH 中有 mysqldump（安装 MySQL 客户端即可）。
 */
import { config } from "dotenv"
import { mkdirSync, writeFileSync, unlinkSync, rmSync, statSync } from "fs"
import { join } from "path"
import { spawnSync } from "child_process"
import { mkdtempSync } from "fs"
import os from "os"

config({ path: join(process.cwd(), ".env") })

function parseMysqlUrl(connectionString) {
  const raw = connectionString?.trim()
  if (!raw) {
    throw new Error("未找到 DATABASE_URL，请在项目根目录配置 .env")
  }
  if (!/^mysql:\/\//i.test(raw)) {
    throw new Error("DATABASE_URL 须为 mysql:// 开头（与本项目 Prisma 配置一致）")
  }
  const withoutQuery = raw.split("?")[0]
  const u = new URL(withoutQuery.replace(/^mysql:/i, "http:"))
  const database = decodeURIComponent((u.pathname || "/").replace(/^\//, "").split("/")[0] || "")
  if (!database) {
    throw new Error("DATABASE_URL 中缺少数据库名（路径部分）")
  }
  return {
    user: decodeURIComponent(u.username || ""),
    password: decodeURIComponent(u.password || ""),
    host: u.hostname,
    port: u.port || "3306",
    database,
  }
}

function writeClientCnf(dir, { host, port, user, password }) {
  const cnf = join(dir, "client.cnf")
  const esc = String(password).replace(/\\/g, "\\\\").replace(/\n/g, "\\n")
  writeFileSync(
    cnf,
    `[client]\nhost=${host}\nport=${port}\nuser=${user}\npassword="${esc.replace(/"/g, '\\"')}"\n`,
    "utf8"
  )
  return cnf
}

const outDir = join(process.cwd(), "data")
const outFile = join(outDir, "database-backup.sql")
mkdirSync(outDir, { recursive: true })

const params = parseMysqlUrl(process.env.DATABASE_URL)
const tmp = mkdtempSync(join(os.tmpdir(), "fanstudio-export-"))
const cnfPath = writeClientCnf(tmp, params)

const r = spawnSync(
  "mysqldump",
  [
    `--defaults-extra-file=${cnfPath}`,
    "--single-transaction",
    "--routines",
    "--triggers",
    "--databases",
    params.database,
  ],
  {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  }
)

try {
  unlinkSync(cnfPath)
} catch {
  /* ignore */
}
try {
  rmSync(tmp, { recursive: true })
} catch {
  /* ignore */
}

if (r.error) {
  if (r.error.code === "ENOENT") {
    console.error("未找到 mysqldump，请先安装 MySQL 客户端并加入 PATH。")
    process.exit(1)
  }
  throw r.error
}
if (r.status !== 0) {
  console.error(r.stderr || r.stdout || `mysqldump 退出码 ${r.status}`)
  process.exit(1)
}

writeFileSync(outFile, r.stdout, "utf8")
const bytes = statSync(outFile).size
console.log(`已导出: ${outFile}（约 ${(bytes / 1024 / 1024).toFixed(2)} MB）`)
console.log("")
console.log("下一步（若要别人 clone 后数据一致）：")
console.log("  · 私有仓库：可把该文件提交进 Git，或单独发给对方。")
console.log("  · 对方：配置好 .env 的 DATABASE_URL 后执行 npm run db:import-for-clone")
