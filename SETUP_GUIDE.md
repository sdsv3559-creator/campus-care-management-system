# Campus Care Setup Guide

This guide will help you set up the Campus Care system with MySQL database and user authentication.

## Prerequisites

1. **XAMPP** installed and running
2. **Node.js** installed
3. **MySQL** running on port 3306

## Database Setup

### Step 1: Create Database

1. Open **phpMyAdmin** (usually at http://localhost/phpmyadmin)
2. Create a new database called `campus_care`
3. Import the SQL file: `database_setup.sql`

**OR** run the SQL commands manually:

```sql
-- Run this in phpMyAdmin or MySQL command line
CREATE DATABASE IF NOT EXISTS campus_care;
USE campus_care;

-- Then copy and paste the contents of database_setup.sql
```

### Step 2: User Registration

The system requires users to register their own accounts. No default accounts are provided for security reasons.

## Backend Setup

### Step 1: Install Dependencies

```bash
cd server
npm install
```

### Step 2: Environment Configuration

Create a `.env` file in the `server` directory:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=campus_care

# Email Configuration (Optional - for email notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
APP_NAME=Campus Care
FROM_EMAIL=noreply@campus.edu

# Server Configuration
PORT=4000
```

### Step 3: Start Backend Server

```bash
cd server
npm run dev
```

The server will start on http://localhost:4000

## Frontend Setup

### Step 1: Install Dependencies

```bash
cd campus-care-demo
npm install
```

### Step 2: Environment Configuration

Create a `.env` file in the `campus-care-demo` directory:

```env
VITE_API_BASE=http://localhost:4000
VITE_EMAIL_BASE=http://localhost:4000
```

### Step 3: Start Frontend

```bash
cd campus-care-demo
npm run dev
```

The frontend will start on http://localhost:5173

## Usage

### Registration

1. Open the application in your browser
2. Click "Don't have an account? Create one"
3. Fill in the registration form:
   - **Username**: Unique username
   - **Email**: Valid email address
   - **Name**: Full name
   - **Role**: Choose between Student, HOD, or Admin
   - **Password**: Minimum 6 characters

### Login

1. Use your registered email and password to login
2. All users must register their own accounts - no default accounts are provided

### Roles and Permissions

- **Student**: Can submit complaints and view their own complaints
- **HOD (Head of Department)**: Can assign complaints to departments
- **Admin**: Can resolve complaints and manage all data

## Features

### For Students
- Submit complaints with title, type, location, priority, and details
- View all their submitted complaints
- Track complaint status and timeline

### For HOD
- View all submitted and assigned complaints
- Assign complaints to departments (Electrical, IT Support, etc.)
- Track complaint progress

### For Admin
- View all complaints in the system
- Resolve complaints
- Send email notifications to students when complaints are resolved

## Troubleshooting

### Database Connection Issues
- Ensure XAMPP MySQL is running
- Check database credentials in `.env` file
- Verify database `campus_care` exists

### Frontend Connection Issues
- Ensure backend server is running on port 4000
- Check `VITE_API_BASE` in frontend `.env` file
- Check browser console for errors

### Email Issues
- Email functionality requires SMTP configuration
- If not configured, complaints will still work but no emails will be sent
- Check SMTP settings in backend `.env` file

## Security Notes

1. **Use strong passwords** for all accounts
2. **Configure proper SMTP** for email notifications
3. **Use HTTPS** in production
4. **Regular database backups** recommended
5. **No default accounts** - all users must register

## File Structure

```
campus-care-demo-with-email/
├── database_setup.sql          # Database schema and initial data
├── SETUP_GUIDE.md             # This guide
├── server/                    # Backend API
│   ├── server.js             # Main server file
│   ├── package.json          # Backend dependencies
│   └── .env                  # Backend configuration
└── campus-care-demo/         # Frontend React app
    ├── src/
    │   ├── ui/
    │   │   ├── App.jsx       # Main application
    │   │   ├── Login.jsx     # Login component
    │   │   └── Register.jsx  # Registration component
    │   └── lib/
    │       └── store.js      # Local storage utilities
    └── .env                  # Frontend configuration
```

## Support

If you encounter any issues:

1. Check the console logs in both frontend and backend
2. Verify all dependencies are installed
3. Ensure XAMPP services are running
4. Check database connection and credentials
