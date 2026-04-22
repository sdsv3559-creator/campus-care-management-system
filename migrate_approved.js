import mysql from 'mysql2/promise'

async function run(){
  const db = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: '',
    database: 'campus_care'
  })
  try {
    console.log('Running migration: add users.approved ...')
    await db.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS approved TINYINT(1) NOT NULL DEFAULT 0")
    const [cols] = await db.execute("SHOW COLUMNS FROM users LIKE 'approved'")
    console.log('Column approved present:', cols.length === 1)
  } finally {
    await db.end()
  }
}
run().catch(e=>{ console.error(e); process.exit(1) })
