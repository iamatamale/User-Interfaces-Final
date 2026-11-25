// sqlite connection + initializer, import `db` anywhere that needs to query
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import Database from 'better-sqlite3'
import { ROOT_DIR } from '../utils/paths.ts'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// database file sits in a data folder next to backend/ and frontend/, same as media
const dataDir = path.join(ROOT_DIR, 'data')
fs.mkdirSync(dataDir, { recursive: true })
export const DB_PATH = path.join(dataDir, 'app.db')

const SCHEMA_PATH = path.join(dirname, 'schema.sql')

// opens (or creates) the database file
export const db = new Database(DB_PATH)

// enforce foreign keys and use WAL for better concurrent reads
db.pragma('foreign_keys = ON')
db.pragma('journal_mode = WAL')

// runs schema.sql against the database, call once on server start
export function initDatabase() {
    const schema = fs.readFileSync(SCHEMA_PATH, 'utf8')
    db.exec(schema)
}
