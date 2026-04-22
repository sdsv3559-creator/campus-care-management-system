# Campus Care Email Notification System

## Overview

The Campus Care system now includes a comprehensive email notification system that ensures all stakeholders (students, HODs, and admins) are properly informed throughout the student registration and complaint handling processes.

## Email Flows

### 1. Student Registration Flow

#### Step 1: Student Registration
- **Trigger**: When a student registers for the first time
- **Recipients**: HOD of the student's class + All admins
- **Email Type**: `student_registration_pending`
- **Subject**: "New student awaiting approval"
- **Content**: Professional HTML template with student details (name, email, class, registration date)

#### Step 2: Student Approval
- **Trigger**: When HOD or admin approves a student
- **Recipients**: 
  - Student (primary notification)
  - HOD of the student's class + All admins (secondary notification)
- **Email Type**: `student_approved`
- **Subject**: "Your account has been approved"
- **Content**: Welcome message with account details and login instructions

### 2. Complaint Handling Flow

#### Step 1: Complaint Submission
- **Trigger**: When a student submits a new complaint
- **Recipients**: HOD of the student's class + All admins
- **Email Type**: `complaint_submitted`
- **Subject**: "New complaint submitted"
- **Content**: Detailed complaint information (title, type, location, priority, student name, description)

#### Step 2: Complaint Resolution
- **Trigger**: When HOD or admin marks a complaint as "Resolved"
- **Recipients**: 
  - Student (primary notification)
  - HOD of the student's class + All admins (secondary notification)
- **Email Type**: `complaint_resolved`
- **Subject**: "Your complaint has been resolved"
- **Content**: Resolution confirmation with complaint details and resolver information

## Email Templates

All email templates are professionally designed with:

- **Responsive HTML design** that works on all email clients
- **Campus Care branding** with consistent colors and styling
- **Clear information hierarchy** with highlighted important details
- **Professional formatting** with proper spacing and typography
- **Mobile-friendly** design that adapts to different screen sizes

### Template Features

- **Header**: Campus Care branding with green color scheme
- **Content Area**: Well-structured information with highlighted sections
- **Footer**: Automated notification disclaimer
- **Styling**: Professional CSS with hover effects and proper spacing

## Configuration

### Environment Variables

```bash
# Required
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL=your-email@gmail.com

# Optional
APP_NAME=Campus Care
NOTIFY_SINGLE_TO=test@example.com  # For testing - redirects all emails
NOTIFY_FALLBACK_TO=admin@example.com,backup@example.com
```

### Email Server Setup

1. **Gmail Setup**:
   - Enable 2-factor authentication
   - Generate an app password
   - Use the app password in `SMTP_PASS`

2. **Other SMTP Providers**:
   - Update `SMTP_HOST` and `SMTP_PORT` accordingly
   - Use appropriate authentication credentials

## Testing

### Test Script

Run the comprehensive test script to verify all email flows:

```bash
cd server
node test-email-notifications.js
```

The test script will:
- Check email configuration
- Test all email templates
- Test student registration flow
- Test complaint handling flow
- Provide detailed success/failure reports

### Manual Testing

1. **Student Registration**:
   - Register a new student
   - Check HOD/admin emails for pending approval notification
   - Approve the student
   - Check student email for approval notification
   - Check HOD/admin emails for approval confirmation

2. **Complaint Handling**:
   - Submit a complaint as a student
   - Check HOD/admin emails for complaint notification
   - Resolve the complaint as admin/HOD
   - Check student email for resolution notification
   - Check HOD/admin emails for resolution confirmation

## Email Recipients Logic

### Student Registration Notifications

- **Pending Approval**: HOD (class-specific) + All admins
- **Approval Confirmation**: Student + HOD (class-specific) + All admins

### Complaint Notifications

- **New Complaint**: HOD (class-specific) + All admins
- **Resolution**: Student + HOD (class-specific) + All admins

### Class-Specific Logic

- HOD notifications are sent only to the HOD responsible for the student's class
- Admin notifications are sent to all users with `role='admin'`
- If no HOD exists for a class, only admins are notified
- If no admins exist, only the relevant HOD is notified

## Error Handling

- **Email failures** are logged but don't interrupt the main workflow
- **Missing recipients** are handled gracefully with warnings
- **SMTP errors** are caught and logged for debugging
- **Template errors** fall back to basic HTML

## Security Features

- **No sensitive data** in email logs (passwords, etc.)
- **Email validation** before sending
- **Rate limiting** through SMTP provider
- **Environment variable protection** for credentials

## Monitoring

- **Email delivery logs** in server console
- **Success/failure tracking** for each email type
- **Message ID tracking** for delivery confirmation
- **Error logging** for debugging issues

## Future Enhancements

Potential improvements for the email system:

1. **Email Templates Management**: Admin interface to customize templates
2. **Email Preferences**: Users can opt-in/out of certain notifications
3. **Email Scheduling**: Delayed notifications for non-urgent updates
4. **Email Analytics**: Track open rates and engagement
5. **Multi-language Support**: Templates in different languages
6. **Rich Media**: Include images and attachments in emails

## Troubleshooting

### Common Issues

1. **Emails not sending**:
   - Check SMTP credentials
   - Verify network connectivity
   - Check email provider limits

2. **Templates not rendering**:
   - Check HTML syntax in templates
   - Test in different email clients
   - Verify CSS compatibility

3. **Wrong recipients**:
   - Check database for correct HOD/admin assignments
   - Verify class assignments for students
   - Check environment variable configuration

### Debug Mode

Enable detailed logging by setting:
```bash
DEBUG=email:*
```

This will provide detailed information about email sending process, template rendering, and recipient selection.


