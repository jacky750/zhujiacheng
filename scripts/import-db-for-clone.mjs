/**
 * 将 data/database-backup.sql 导入到 .env 中 DATABASE_URL 指向的 MySQL。
 * 适用于「空 MySQL / 可覆盖」环境；导入前请自行备份目标库。
 *
 * 需要本机 PATH 中有 mysql 客户端。
 */
import { config } from "dotenv"
import { existsSync, readFileSync, unlinkSync, rmSync } from "fs"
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
    throw new Error("DATABASE_URL 须为 mysql:// 开头")
  }
  const withoutQuery = raw.split("?")[0]
  const u = new URL(withoutQuery.replace(/^mysql:/i, "http:"))
  const database = decodeURIComponent((u.pathname || "/").replace(/^\//, "").split("/")[0] || "")
  if (!database) {
    throw new Error("DATABASE_URL 中缺少数据库名")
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

const sqlFile = join(process.cwd(), "data", "database-backup.sql")
if (!existsSync(sqlFile)) {
  console.error(`未找到 ${sqlFile}`)
  console.error("请向项目维护者索取 database-backup.sql，或让对方先执行 npm run db:export-for-clone 生成备份。")
  process.exit(1)
}

const params = parseMysqlUrl(process.env.DATABASE_URL)
const tmp = mkdtempSync(join(os.tmpdir(), "fanstudio-import-"))
const cnfPath = writeClientCnf(tmp, params)

const sql = readFileSync(sqlFile, "utf8")
const r = spawnSync("mysql", [`--defaults-extra-file=${cnfPath}`], {
  input: sql,
  encoding: "utf8",
  maxBuffer: 256 * 1024 * 1024,
})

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
    console.error("未找到 mysql 客户端，请先安装 MySQL 并加入 PATH。")
    process.exit(1)
  }
  throw r.error
}
if (r.status !== 0) {
  console.error(r.stderr || r.stdout || `mysql 退出码 ${r.status}`)
  process.exit(1)
}

console.log(`已从 ${sqlFile} 导入到 MySQL（库: ${params.database}）`)
console.log("请继续执行: npx prisma generate && npm run dev")
