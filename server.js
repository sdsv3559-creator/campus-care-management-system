import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import nodemailer from 'nodemailer'
import mysql from 'mysql2/promise'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json())

// Database connection
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'campus_care'
}

let db
async function connectDB() {
  try {
    // First, ensure database exists
    const bootstrap = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password
    })
    await bootstrap.execute(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``)
    await bootstrap.end()

    // Connect to the target database
    db = await mysql.createConnection(dbConfig)

    // Ensure required tables exist
    await db.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) NOT NULL UNIQUE,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role ENUM('student','hod','admin') NOT NULL DEFAULT 'student',
        class VARCHAR(50) NULL,
        staff_id VARCHAR(100) NULL,
        approved TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `)

    // Ensure staff_id exists for older databases
    const [staffCol] = await db.execute("SHOW COLUMNS FROM users LIKE 'staff_id'")
    if (staffCol.length === 0) {
      await db.execute("ALTER TABLE users ADD COLUMN staff_id VARCHAR(100) NULL")
    }

    await db.execute(`
      CREATE TABLE IF NOT EXISTS complaints (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        type VARCHAR(100) NOT NULL,
        location VARCHAR(255) NOT NULL,
        priority VARCHAR(50) NULL,
        details TEXT NOT NULL,
        class VARCHAR(50) NULL,
        status ENUM('Submitted','Assigned','In Progress','Resolved') NOT NULL DEFAULT 'Submitted',
        assignee VARCHAR(100) NOT NULL DEFAULT 'Unassigned',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_complaints_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `)

    await db.execute(`
      CREATE TABLE IF NOT EXISTS complaint_timeline (
        id INT AUTO_INCREMENT PRIMARY KEY,
        complaint_id INT NOT NULL,
        action_text VARCHAR(500) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_timeline_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `)

    await db.execute(`
      CREATE TABLE IF NOT EXISTS feedback (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        class VARCHAR(50) NOT NULL,
        status ENUM('unread','read') NOT NULL DEFAULT 'unread',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_feedback_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `)

    await db.execute(`
      CREATE TABLE IF NOT EXISTS notices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        author_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        target_class VARCHAR(50) NOT NULL DEFAULT 'all',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_notices_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `)

    await db.execute(`
      CREATE TABLE IF NOT EXISTS password_resets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        token VARCHAR(64) NOT NULL UNIQUE,
        expires_at DATETIME NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX (user_id),
        CONSTRAINT fk_pw_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `)

    await db.execute(`
      CREATE TABLE IF NOT EXISTS password_otps (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        otp VARCHAR(6) NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX (user_id),
        CONSTRAINT fk_pwotp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `)

    console.log('Connected to MySQL and ensured schema is ready')
  } catch (error) {
    console.error('Database connection or initialization failed:', error.message)
    process.exit(1)
  }
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
})

// Helper: safe notification sender with optional fallback
async function sendNotification(recipients, subject, html){
  try {
    // If NOTIFY_SINGLE_TO is set, always send ONLY to this address
    const single = (process.env.NOTIFY_SINGLE_TO || '').trim()
    const list = single
      ? [single]
      : (Array.isArray(recipients) ? recipients.filter(Boolean) : (recipients ? [recipients] : []))
    const fallback = (process.env.NOTIFY_FALLBACK_TO || '')
      .split(',')
      .map(s=>s.trim())
      .filter(Boolean)
    const final = Array.from(new Set([...list, ...fallback]))
    if(final.length === 0){
      console.warn('Notification skipped: no recipients for subject:', subject)
      return
    }
    const info = await transporter.sendMail({
      from: `${process.env.APP_NAME || 'Campus Care'} <${process.env.FROM_EMAIL || 'noreply@example.com'}>`,
      to: final.join(','),
      subject,
      html
    })
    console.log('Notification sent to', final.join(','), 'id=', info.messageId)
  } catch (e) {
    console.error('Notify failed:', e.message)
  }
}

// Enhanced email template helper
function createEmailTemplate(type, data) {
  const appName = process.env.APP_NAME || 'Campus Care'
  const baseStyle = `
    <style>
      body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
      .container { max-width: 600px; margin: 0 auto; padding: 20px; }
      .header { background: #4CAF50; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
      .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
      .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      .highlight { background: #e8f5e8; padding: 10px; border-left: 4px solid #4CAF50; margin: 10px 0; }
      .button { background: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 10px 0; }
    </style>
  `
  
  switch(type) {
    case 'student_registration_pending':
      return `${baseStyle}
        <div class="container">
          <div class="header">
            <h2>${appName} - New Student Registration</h2>
          </div>
          <div class="content">
            <p><strong>A new student has registered and is awaiting approval.</strong></p>
            <div class="highlight">
              <p><strong>Student Details:</strong></p>
              <p><strong>Name:</strong> ${data.name || data.username}</p>
              <p><strong>Email:</strong> ${data.email}</p>
              <p><strong>Class:</strong> ${data.class || 'Not specified'}</p>
              <p><strong>Registration Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
            <p>Please review and approve this student registration in the admin panel.</p>
            <p>This notification was sent to HOD and Admin for the ${data.class || 'respective'} class.</p>
          </div>
          <div class="footer">
            <p>This is an automated notification from ${appName}</p>
          </div>
        </div>`
    
    case 'student_approved':
      return `${baseStyle}
        <div class="container">
          <div class="header">
            <h2>${appName} - Account Approved</h2>
          </div>
          <div class="content">
            <p>Hello <strong>${data.name || 'Student'}</strong>,</p>
            <div class="highlight">
              <p><strong>Great news! Your account has been approved.</strong></p>
              <p>You can now log in to the ${appName} system and access all features.</p>
            </div>
            <p><strong>Your Account Details:</strong></p>
            <p><strong>Email:</strong> ${data.email}</p>
            <p><strong>Class:</strong> ${data.class || 'Not specified'}</p>
            <p>Welcome to ${appName}! If you have any questions, please contact your HOD or admin.</p>
          </div>
          <div class="footer">
            <p>This is an automated notification from ${appName}</p>
          </div>
        </div>`
    
    case 'complaint_submitted':
      return `${baseStyle}
        <div class="container">
          <div class="header">
            <h2>${appName} - New Complaint Submitted</h2>
          </div>
          <div class="content">
            <p><strong>A new complaint has been submitted and requires attention.</strong></p>
            <div class="highlight">
              <p><strong>Complaint Details:</strong></p>
              <p><strong>Title:</strong> ${data.title}</p>
              <p><strong>Type:</strong> ${data.type}</p>
              <p><strong>Location:</strong> ${data.location}</p>
              <p><strong>Priority:</strong> ${data.priority || 'Normal'}</p>
              <p><strong>Class:</strong> ${data.class || 'Not specified'}</p>
              <p><strong>Student:</strong> ${data.studentName}</p>
            </div>
            <p><strong>Description:</strong></p>
            <p>${data.details}</p>
            <p>Please review and take appropriate action on this complaint.</p>
            <p>This notification was sent to the HOD of the ${data.class || 'respective'} class.</p>
          </div>
          <div class="footer">
            <p>This is an automated notification from ${appName}</p>
          </div>
        </div>`

    case 'feedback_read':
      return `${baseStyle}
        <div class="container">
          <div class="header">
            <h2>${appName} - Feedback Read</h2>
          </div>
          <div class="content">
            <p>Hello <strong>${data.studentName || 'Student'}</strong>,</p>
            <div class="highlight">
              <p>Your feedback has been reviewed by the department.</p>
            </div>
            <p><strong>Title:</strong> ${data.title}</p>
            <p>Thank you for sharing your feedback with us.</p>
          </div>
          <div class="footer">
            <p>This is an automated notification from ${appName}</p>
          </div>
        </div>`
    
    case 'complaint_resolved':
      return `${baseStyle}
        <div class="container">
          <div class="header">
            <h2>${appName} - Complaint Resolved</h2>
          </div>
          <div class="content">
            <p>Hello <strong>${data.studentName || 'Student'}</strong>,</p>
            <div class="highlight">
              <p><strong>Your complaint has been resolved!</strong></p>
            </div>
            <p><strong>Complaint Details:</strong></p>
            <p><strong>Title:</strong> ${data.title}</p>
            <p><strong>Type:</strong> ${data.type}</p>
            <p><strong>Location:</strong> ${data.location}</p>
            <p><strong>Status:</strong> <span style="color: #4CAF50; font-weight: bold;">RESOLVED</span></p>
            <p><strong>Resolved by:</strong> ${data.assignee || 'Admin/HOD'}</p>
            <p>Thank you for using ${appName}. If you have any further concerns, please don't hesitate to submit a new complaint.</p>
          </div>
          <div class="footer">
            <p>This is an automated notification from ${appName}</p>
          </div>
        </div>`
    
    default:
      return html || '<p>Notification from Campus Care</p>'
  }
}

// Allowed classes and predefined staff IDs (stored in code)
const allowedClasses = ['cse','datascience','ec','aiml','civil','mech']
function normalizeClass(value){
  if(!value) return null
  const v = String(value).trim().toLowerCase()
  return allowedClasses.includes(v) ? v : null
}

const allowedStaff = {
  admin: ['ADM001'],
  hod: {
    cse: 'HODCSE01',
    datascience: 'HODDS01',
    ec: 'HODEC01',
    aiml: 'HODAI01',
    civil: 'HODCV01',
    mech: 'HODME01'
  }
}

app.get('/health', (req,res)=> res.json({ ok: true }))

// User Registration
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password, role = 'student', class: userClass, staffId } = req.body
    
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' })
    }

    // Check if user already exists
    const [existingUsers] = await db.execute(
      'SELECT id FROM users WHERE email = ? OR username = ?',
      [email, username]
    )

    if (existingUsers.length > 0) {
      return res.status(400).json({ error: 'User already exists with this email or username' })
    }

    // Validate staffId for HOD/Admin
    if (role === 'admin') {
      if (!staffId || !allowedStaff.admin.includes(staffId)) {
        return res.status(400).json({ error: 'Invalid Admin staff ID' })
      }
    }
    if (role === 'hod') {
      const normClass = normalizeClass(userClass)
      if (!normClass) {
        return res.status(400).json({ error: 'HOD must specify class' })
      }
      const expected = allowedStaff.hod[normClass]
      if (!staffId || !expected || staffId !== expected) {
        return res.status(400).json({ error: 'Invalid HOD staff ID for class' })
      }
      // overwrite userClass with normalized
      req.body.class = normClass
    }

    // Validate student class if provided
    if (role === 'student' && userClass) {
      const norm = normalizeClass(userClass)
      if (!norm) return res.status(400).json({ error: 'Invalid class' })
      req.body.class = norm
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Insert new user (name will be username by default)
    // Students require approval; maintenance (hod/admin) gets auto-approved
    const approved = role === 'student' ? 0 : 1
    const [result] = await db.execute(
      'INSERT INTO users (username, email, password, name, role, class, staff_id, approved) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [username, email, hashedPassword, username, role, normalizeClass(userClass) || null, staffId || null, approved]
    )

    // If a student registers (pending), notify HOD of that class and all admins
    if (role === 'student') {
      try {
        const cls = normalizeClass(req.body.class)
        const recipients = []
        if (cls) {
          const [hodRows] = await db.execute("SELECT email FROM users WHERE role='hod' AND class = ? LIMIT 1", [cls])
          if (hodRows.length && hodRows[0].email) recipients.push(hodRows[0].email)
        }
        const [admins] = await db.execute("SELECT email FROM users WHERE role='admin'")
        for (const a of admins) { if (a.email) recipients.push(a.email) }
        if (recipients.length) {
          const html = createEmailTemplate('student_registration_pending', {
            name: username,
            username: username,
            email: email,
            class: cls
          })
          await sendNotification(recipients, 'New student awaiting approval', html)
        }
      } catch (e) { console.error('Notify on student register failed:', e.message) }
    }

    res.json({ 
      success: true, 
      message: 'User registered successfully',
      userId: result.insertId 
    })
  } catch (error) {
    console.error('Registration error:', error)
    res.status(500).json({ error: 'Registration failed' })
  }
})

// User Login
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    // Find user by email
    const [users] = await db.execute(
      'SELECT id, username, email, password, name, role, class, approved FROM users WHERE email = ?',
      [email]
    )

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const user = users[0]

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password)
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    // Block unapproved students
    if (user.role === 'student' && Number(user.approved) !== 1) {
      return res.status(403).json({ error: 'Awaiting admin approval' })
    }

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user
    res.json({ 
      success: true, 
      user: userWithoutPassword 
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ error: 'Login failed' })
  }
})

// List pending students for approval (HOD/Admin)
app.get('/api/students/pending', async (req, res) => {
  try {
    const { class: userClass } = req.query
    let sql = `SELECT id, username, email, class, approved, created_at FROM users WHERE role='student' AND approved=0`
    const params = []
    if (userClass && userClass !== 'all') { sql += ' AND class = ?'; params.push(userClass) }
    sql += ' ORDER BY id DESC'
    const [rows] = await db.execute(sql, params)
    res.json({ students: rows })
  } catch (error) {
    console.error('List pending students error:', error)
    res.status(500).json({ error: 'Failed to list pending students' })
  }
})

// List approved students (filter by class, for HOD/Admin)
app.get('/api/students/approved', async (req, res) => {
  try {
    const { class: userClass } = req.query
    let sql = `SELECT id, username, email, class, approved, created_at FROM users WHERE role='student' AND approved=1`
    const params = []
    if (userClass && userClass !== 'all') { sql += ' AND class = ?'; params.push(userClass) }
    sql += ' ORDER BY id DESC'
    const [rows] = await db.execute(sql, params)
    res.json({ students: rows })
  } catch (error) {
    console.error('List approved students error:', error)
    res.status(500).json({ error: 'Failed to list approved students' })
  }
})

// Approve a single student (auto-unapprove others)
app.put('/api/students/:id/approve', async (req, res) => {
  try {
    const { id } = req.params
    // Approve this student (do not unapprove others)
    const [result] = await db.execute(`UPDATE users SET approved=1 WHERE id=? AND role='student'`, [id])
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Student not found' })
    }
    // Notify student, HOD, and admins about approval
    try {
      const [srows] = await db.execute("SELECT email, name, class FROM users WHERE id=?", [id])
      const student = srows[0]
      
      // Notify student about approval
      if (student && student.email) {
        const html = createEmailTemplate('student_approved', {
          name: student.name,
          email: student.email,
          class: student.class
        })
        await transporter.sendMail({
          from: `${process.env.APP_NAME || 'Campus Care'} <${process.env.FROM_EMAIL || 'noreply@example.com'}>`,
          to: student.email,
          subject: 'Your account has been approved',
          html
        })
      }
      
      // Notify HOD and admins about the approval
      const recipients = []
      if (student && student.class) {
        const [hodRows] = await db.execute("SELECT email FROM users WHERE role='hod' AND class = ? LIMIT 1", [student.class])
        if (hodRows.length && hodRows[0].email) recipients.push(hodRows[0].email)
      }
      const [admins] = await db.execute("SELECT email FROM users WHERE role='admin'")
      for (const a of admins) { if (a.email) recipients.push(a.email) }
      
      if (recipients.length) {
        const html = `<p>A student has been approved.</p>
          <p><b>Student ID:</b> ${id}<br/>
          <b>Name:</b> ${student?.name || 'Unknown'}<br/>
          <b>Email:</b> ${student?.email || 'Unknown'}<br/>
          <b>Class:</b> ${student?.class || 'Not specified'}</p>
          <p>This notification was sent to HOD and Admin.</p>`
        await sendNotification(recipients, 'Student approved', html)
      }
    } catch (e) { console.error('Notify on approval failed:', e.message) }

    res.json({ success: true })
  } catch (error) {
    console.error('Approve student error:', error)
    res.status(500).json({ error: 'Failed to approve student' })
  }
})

// Remove a student (Admin/HOD)
app.delete('/api/students/:id', async (req, res) => {
  try {
    const { id } = req.params
    const [result] = await db.execute(`DELETE FROM users WHERE id=? AND role='student'`, [id])
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Student not found' })
    }
    res.json({ success: true })
  } catch (error) {
    console.error('Delete student error:', error)
    res.status(500).json({ error: 'Failed to delete student' })
  }
})

// Get all complaints for a user
app.get('/api/complaints/:userId', async (req, res) => {
  try {
  const { userId } = req.params
  const { role, class: userClass } = req.query

    let query, params
  if (role === 'admin') {
      if (userClass && userClass !== 'all') {
        query = `
          SELECT c.*, u.name as student_name, u.email as student_email, u.class as student_class
          FROM complaints c
          LEFT JOIN users u ON c.student_id = u.id
          WHERE (c.class = ? OR u.class = ?)
          ORDER BY c.created_at DESC
        `
        params = [userClass, userClass]
      } else {
        query = `
          SELECT c.*, u.name as student_name, u.email as student_email, u.class as student_class
          FROM complaints c
          LEFT JOIN users u ON c.student_id = u.id
          ORDER BY c.created_at DESC
        `
        params = []
      }
    } else if (role === 'hod') {
      let hodClass = userClass
      if (!hodClass || hodClass === 'all') {
        const [hodRows] = await db.execute('SELECT class FROM users WHERE id = ? AND role = \"hod\"', [userId])
        hodClass = (hodRows[0] && hodRows[0].class) || null
      }
      if (hodClass) {
        query = `
          SELECT c.*, u.name as student_name, u.email as student_email, u.class as student_class
          FROM complaints c
          LEFT JOIN users u ON c.student_id = u.id
          WHERE c.status IN ('Submitted', 'Assigned') AND (c.class = ? OR u.class = ?)
          ORDER BY c.created_at DESC
        `
        params = [hodClass, hodClass]
      } else {
        // If no class is defined for HOD, return empty list
        query = `SELECT * FROM complaints WHERE 1=0`
        params = []
      }
    } else {
      // For students, show complaints from their class only
      query = `
        SELECT c.*, u.name as student_name, u.class as student_class
        FROM complaints c
        LEFT JOIN users u ON c.student_id = u.id
        WHERE c.student_id = ? OR (c.class = ? AND c.class IS NOT NULL)
        ORDER BY c.created_at DESC
      `
      params = [userId, userClass]
    }

    const [complaints] = await db.execute(query, params)
    
    // Get timeline for each complaint
    for (let complaint of complaints) {
      const [timeline] = await db.execute(
        'SELECT * FROM complaint_timeline WHERE complaint_id = ? ORDER BY created_at ASC',
        [complaint.id]
      )
      complaint.timeline = timeline
    }

    res.json({ complaints })
  } catch (error) {
    console.error('Get complaints error:', error)
    res.status(500).json({ error: 'Failed to fetch complaints' })
  }
})

// Create complaint
app.post('/api/complaints', async (req, res) => {
  try {
    const { studentId, title, type, location, priority, details, class: complaintClass } = req.body
    
    if (!studentId || !title || !type || !location || !details) {
      return res.status(400).json({ error: 'All fields are required' })
    }

    const [result] = await db.execute(
      'INSERT INTO complaints (student_id, title, type, location, priority, details, class) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [studentId, title, type, location, priority, details, complaintClass]
    )

    // Add initial timeline entry
    await db.execute(
      'INSERT INTO complaint_timeline (complaint_id, action_text) VALUES (?, ?)',
      [result.insertId, 'Submitted by student']
    )

    // Notify HOD of the student's class and Admins about new complaint
    try {
      const [srows] = await db.execute('SELECT name, class FROM users WHERE id=?', [studentId])
      const s = srows[0] || {}
      const cls = complaintClass || s.class || null
      const recipients = []
      if (cls) {
        const [hodRows] = await db.execute("SELECT email FROM users WHERE role='hod' AND class = ? LIMIT 1", [cls])
        if (hodRows.length && hodRows[0].email) recipients.push(hodRows[0].email)
      }
      const [admins] = await db.execute("SELECT email FROM users WHERE role='admin'")
      for (const a of admins) { if (a.email) recipients.push(a.email) }
      if (recipients.length) {
        const html = createEmailTemplate('complaint_submitted', {
          title: title,
          type: type,
          location: location,
          priority: priority,
          class: cls,
          studentName: s.name || 'Unknown Student',
          details: details
        })
        await sendNotification(recipients, 'New complaint submitted', html)
      }
    } catch (e) { console.error('Notify on complaint create failed:', e.message) }

    res.json({ 
      success: true, 
      complaintId: result.insertId,
      message: 'Complaint submitted successfully' 
    })
  } catch (error) {
    console.error('Create complaint error:', error)
    res.status(500).json({ error: 'Failed to create complaint' })
  }
})

// Update complaint status (for HOD and Admin)
app.put('/api/complaints/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { status, assignee, action } = req.body

    let previous
    if (status) {
      const [prevRows] = await db.execute('SELECT c.*, u.email as student_email, u.name as student_name FROM complaints c LEFT JOIN users u ON c.student_id = u.id WHERE c.id = ?', [id])
      previous = prevRows[0]
      await db.execute(
        'UPDATE complaints SET status = ?, assignee = ? WHERE id = ?',
        [status, assignee || 'Unassigned', id]
      )
    }

    if (action) {
      await db.execute(
        'INSERT INTO complaint_timeline (complaint_id, action_text) VALUES (?, ?)',
        [id, action]
      )
    }

    // If resolved, send notification email to student and notify HOD/admin
    if (status === 'Resolved' && previous && previous.student_email) {
      try {
        // Notify student about resolution
        const html = createEmailTemplate('complaint_resolved', {
          studentName: previous.student_name,
          title: previous.title,
          type: previous.type,
          location: previous.location,
          assignee: assignee || 'Admin/HOD'
        })
        await transporter.sendMail({
          from: `${process.env.APP_NAME || 'Campus Care'} <${process.env.FROM_EMAIL || 'noreply@example.com'}>`,
          to: previous.student_email,
          subject: 'Your complaint has been resolved',
          html
        })
        
        // Notify HOD and admins about the resolution
        const recipients = []
        if (previous.class) {
          const [hodRows] = await db.execute("SELECT email FROM users WHERE role='hod' AND class = ? LIMIT 1", [previous.class])
          if (hodRows.length && hodRows[0].email) recipients.push(hodRows[0].email)
        }
        const [admins] = await db.execute("SELECT email FROM users WHERE role='admin'")
        for (const a of admins) { if (a.email) recipients.push(a.email) }
        
        if (recipients.length) {
          const resolutionHtml = `<p>A complaint has been resolved.</p>
            <p><b>Complaint ID:</b> ${id}<br/>
            <b>Title:</b> ${previous.title}<br/>
            <b>Student:</b> ${previous.student_name}<br/>
            <b>Class:</b> ${previous.class || 'Not specified'}<br/>
            <b>Resolved by:</b> ${assignee || 'Admin/HOD'}</p>
            <p>This notification was sent to HOD and Admin.</p>`
          await sendNotification(recipients, 'Complaint resolved', resolutionHtml)
        }
      } catch (e) {
        console.error('Email send failed (complaint resolved):', e.message)
      }
    }

    res.json({ success: true, message: 'Complaint updated successfully' })
  } catch (error) {
    console.error('Update complaint error:', error)
    res.status(500).json({ error: 'Failed to update complaint' })
  }
})

// Submit feedback (students to admin/HOD)
app.post('/api/feedback', async (req, res) => {
  try {
    const { studentId, title, message, class: feedbackClass } = req.body
    
    if (!studentId || !title || !message || !feedbackClass) {
      return res.status(400).json({ error: 'All fields are required' })
    }

    const [result] = await db.execute(
      'INSERT INTO feedback (student_id, title, message, class) VALUES (?, ?, ?, ?)',
      [studentId, title, message, feedbackClass]
    )

    // Notify HOD of the student's class and Admins about new feedback
    try {
      const [srows] = await db.execute('SELECT name, class FROM users WHERE id=?', [studentId])
      const s = srows[0] || {}
      const cls = feedbackClass || s.class || null
      const recipients = []
      if (cls) {
        const [hodRows] = await db.execute("SELECT email FROM users WHERE role='hod' AND class = ? LIMIT 1", [cls])
        if (hodRows.length && hodRows[0].email) recipients.push(hodRows[0].email)
      }
      const [admins] = await db.execute("SELECT email FROM users WHERE role='admin'")
      for (const a of admins) { if (a.email) recipients.push(a.email) }
      if (recipients.length) {
        const html = `<p>New feedback received.</p>
          <p><b>Title:</b> ${title}<br/>
          <b>Class:</b> ${cls || ''}</p>`
        await sendNotification(recipients, 'New feedback received', html)
      }
    } catch (e) { console.error('Notify on feedback failed:', e.message) }

    res.json({ 
      success: true, 
      feedbackId: result.insertId,
      message: 'Feedback submitted successfully' 
    })
  } catch (error) {
    console.error('Submit feedback error:', error)
    res.status(500).json({ error: 'Failed to submit feedback' })
  }
})

// Get feedback (for admin/HOD)
app.get('/api/feedback', async (req, res) => {
  try {
    const { role, class: userClass, hodId } = req.query

    let query, params
    if (role === 'admin' || role === 'hod') {
      let scopeClass = userClass
      if (role === 'hod' && (!scopeClass || scopeClass === 'all')) {
        if (hodId) {
          const [rows] = await db.execute('SELECT class FROM users WHERE id = ? AND role = \"hod\"', [hodId])
          scopeClass = (rows[0] && rows[0].class) || null
        }
      }
      if (scopeClass && scopeClass !== 'all') {
        query = `
          SELECT f.*, u.name as student_name, u.email as student_email, u.class as student_class
          FROM feedback f
          LEFT JOIN users u ON f.student_id = u.id
          WHERE (f.class = ? OR u.class = ?)
          ORDER BY f.created_at DESC
        `
        params = [scopeClass, scopeClass]
      } else {
        // HOD with no class should see nothing; admin sees all
        if (role === 'admin') {
          query = `
            SELECT f.*, u.name as student_name, u.email as student_email, u.class as student_class
            FROM feedback f
            LEFT JOIN users u ON f.student_id = u.id
            ORDER BY f.created_at DESC
          `
          params = []
        } else {
          query = `SELECT * FROM feedback WHERE 1=0`
          params = []
        }
      }
    } else {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    const [feedback] = await db.execute(query, params)
    res.json({ feedback })
  } catch (error) {
    console.error('Get feedback error:', error)
    res.status(500).json({ error: 'Failed to fetch feedback' })
  }
})

// Mark feedback as read
app.put('/api/feedback/:id/read', async (req, res) => {
  try {
    const { id } = req.params
    
    // Fetch feedback with student info
    const [rows] = await db.execute(
      `SELECT f.*, u.email as student_email, u.name as student_name
       FROM feedback f
       LEFT JOIN users u ON f.student_id = u.id
       WHERE f.id = ?`,
      [id]
    )

    await db.execute(
      'UPDATE feedback SET status = ? WHERE id = ?',
      ['read', id]
    )

    // Notify student that their feedback was read (best-effort)
    try {
      const fb = rows[0]
      if (fb && fb.student_email) {
        const html = createEmailTemplate('feedback_read', {
          title: fb.title,
          studentName: fb.student_name || 'Student'
        })
        await transporter.sendMail({
          from: `${process.env.APP_NAME || 'Campus Care'} <${process.env.FROM_EMAIL || 'noreply@example.com'}>`,
          to: fb.student_email,
          subject: 'Your feedback has been read',
          html
        })
      }
    } catch(e) {
      console.error('Notify student on feedback read failed:', e.message)
    }

    res.json({ success: true, message: 'Feedback marked as read' })
  } catch (error) {
    console.error('Mark feedback read error:', error)
    res.status(500).json({ error: 'Failed to mark feedback as read' })
  }
})

// Create notice (admin/HOD)
app.post('/api/notices', async (req, res) => {
  try {
    const { authorId, title, message, targetClass = 'all', role: authorRole } = req.body
    
    if (!authorId || !title || !message) {
      return res.status(400).json({ error: 'All fields are required' })
    }

    // If author is HOD, force target class to their class
    let finalTargetClass = targetClass
    if (authorRole === 'hod') {
      const [rows] = await db.execute('SELECT class FROM users WHERE id = ? AND role = \"hod\"', [authorId])
      finalTargetClass = (rows[0] && rows[0].class) || 'all'
    }

    const [result] = await db.execute(
      'INSERT INTO notices (author_id, title, message, target_class) VALUES (?, ?, ?, ?)',
      [authorId, title, message, finalTargetClass]
    )

    // Send emails to matching students (best-effort)
    try {
      let sql = `SELECT name, email FROM users WHERE role='student' AND approved=1`
      const params = []
      if (finalTargetClass && finalTargetClass !== 'all') {
        sql += ' AND class = ?'
        params.push(finalTargetClass)
      }
      const [students] = await db.execute(sql, params)
      const batches = students.slice(0, 200) // avoid spamming too many emails at once
      for (const s of batches) {
        if (!s.email) continue
        const html = `<p>Hello ${s.name || 'Student'},</p>
          <p><b>New Notice:</b> ${title}</p>
          <p>${message}</p>
          <p>Regards,<br/>${process.env.APP_NAME || 'Campus Care'}</p>`
        try {
          await transporter.sendMail({
            from: `${process.env.APP_NAME || 'Campus Care'} <${process.env.FROM_EMAIL || 'noreply@example.com'}>`,
            to: s.email,
            subject: `New notice: ${title}`,
            html
          })
        } catch (e) {
          console.error('Email send failed (notice):', e.message)
        }
      }
    } catch (e) {
      console.error('Failed to queue notice emails:', e.message)
    }

    res.json({ 
      success: true, 
      noticeId: result.insertId,
      message: 'Notice posted successfully' 
    })
  } catch (error) {
    console.error('Create notice error:', error)
    res.status(500).json({ error: 'Failed to create notice' })
  }
})

// Get notices (for students)
app.get('/api/notices', async (req, res) => {
  try {
    const { class: userClass } = req.query

    const [notices] = await db.execute(
      `SELECT n.*, u.name as author_name 
       FROM notices n
       LEFT JOIN users u ON n.author_id = u.id
       WHERE n.target_class = ? OR n.target_class = 'all'
       ORDER BY n.created_at DESC`,
      [userClass]
    )

    res.json({ notices })
  } catch (error) {
    console.error('Get notices error:', error)
    res.status(500).json({ error: 'Failed to fetch notices' })
  }
})

app.post('/api/notify', async (req, res) => {
  try {
    const { to, subject, html } = req.body
    if(!to || !subject || !html) return res.status(400).json({ error: 'Missing fields' })

    const info = await transporter.sendMail({
      from: `${process.env.APP_NAME || 'Campus Care'} <${process.env.FROM_EMAIL || 'noreply@example.com'}>`,
      to, subject, html
    })
    res.json({ ok: true, id: info.messageId })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Email send failed' })
  }
})

// Request password reset (reset link)
app.post('/api/password/forgot', async (req, res) => {
  try {
    const { email } = req.body || {}
    if (!email) return res.json({ ok: true })
    const [rows] = await db.execute('SELECT id, name FROM users WHERE email=?', [email])
    if (rows.length) {
      const user = rows[0]
      const token = crypto.randomBytes(32).toString('hex')
      const expiresAt = new Date(Date.now() + 60*60*1000) // 60 min
      await db.execute('INSERT INTO password_resets (user_id, token, expires_at) VALUES (?,?,?)', [user.id, token, expiresAt])
      const reset_link = `${process.env.FRONTEND_ORIGIN || 'http://localhost:5173'}/reset?token=${token}`
      return res.json({ ok: true, to_email: email, to_name: user.name || 'User', reset_link })
    }
    res.json({ ok: true })
  } catch (e) {
    console.error('forgot error:', e)
    res.json({ ok: true })
  }
})

// Perform password reset using link token
app.post('/api/password/reset', async (req, res) => {
  try {
    const { token, newPassword } = req.body || {}
    if (!token || !newPassword) return res.status(400).json({ error: 'Invalid request' })
    const [rows] = await db.execute('SELECT user_id FROM password_resets WHERE token=? AND expires_at > NOW()', [token])
    if (!rows.length) return res.status(400).json({ error: 'Invalid or expired link' })
    const userId = rows[0].user_id
    const hash = await bcrypt.hash(newPassword, 10)
    await db.execute('UPDATE users SET password=? WHERE id=?', [hash, userId])
    await db.execute('DELETE FROM password_resets WHERE user_id=?', [userId])
    res.json({ ok: true })
  } catch (e) {
    console.error('reset error:', e)
    res.status(500).json({ error: 'Reset failed' })
  }
})

// Request OTP for password reset
app.post('/api/password/otp/start', async (req, res) => {
  try {
    const { email } = req.body || {}
    if (!email) return res.json({ ok: true })
    const [rows] = await db.execute('SELECT id, name FROM users WHERE email=?', [email])
    if (rows.length) {
      const user = rows[0]
      const otp = ('' + Math.floor(100000 + Math.random()*900000)).slice(-6)
      const expiresAt = new Date(Date.now() + 60*1000)
      await db.execute('DELETE FROM password_otps WHERE user_id=?', [user.id])
      await db.execute('INSERT INTO password_otps (user_id, otp, expires_at) VALUES (?,?,?)', [user.id, otp, expiresAt])
      try {
        const html = `<p>Hello ${user.name || 'User'},</p>
          <p>Your one-time password (OTP) is:</p>
          <p style="font-size:20px;font-weight:bold;letter-spacing:3px">${otp}</p>
          <p>This code expires in 15 minutes.</p>
          <p>Regards,<br/>${process.env.APP_NAME || 'Campus Care'}</p>`
        await transporter.sendMail({
          from: `${process.env.APP_NAME || 'Campus Care'} <${process.env.FROM_EMAIL || 'noreply@example.com'}>`,
          to: email,
          subject: 'Your password reset OTP',
          html
        })
      } catch (e) {
        console.error('OTP email send failed:', e.message)
      }
      return res.json({ ok: true })
    }
    res.json({ ok: true })
  } catch (e) {
    console.error('otp start error:', e)
    res.json({ ok: true })
  }
})

// Verify OTP and set new password
app.post('/api/password/otp/verify', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body || {}
    if (!email || !otp || !newPassword) return res.status(400).json({ error: 'Invalid request' })
    const [users] = await db.execute('SELECT id FROM users WHERE email=?', [email])
    if (!users.length) return res.status(400).json({ error: 'Invalid request' })
    const userId = users[0].id
    const [rows] = await db.execute('SELECT id FROM password_otps WHERE user_id=? AND otp=? AND expires_at > NOW()', [userId, otp])
    if (!rows.length) return res.status(400).json({ error: 'Invalid or expired OTP' })
    const hash = await bcrypt.hash(newPassword, 10)
    await db.execute('UPDATE users SET password=? WHERE id=?', [hash, userId])
    await db.execute('DELETE FROM password_otps WHERE user_id=?', [userId])
    res.json({ ok: true })
  } catch (e) {
    console.error('otp verify error:', e)
    res.status(500).json({ error: 'Reset failed' })
  }
})

const port = process.env.PORT || 4000
app.listen(port, async () => {
  await connectDB()
  console.log('Server running on http://localhost:'+port)
})
