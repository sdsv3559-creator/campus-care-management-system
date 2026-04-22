# Campus Care Email Notification Flow Diagram

## Student Registration Flow

```
Student Registration Process:
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Student       │    │   System         │    │   HOD/Admin     │
│   Registers     │───▶│   Processes      │───▶│   Receives      │
│                 │    │   Registration   │    │   Notification  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │   Email Sent:     │
                       │   "New student    │
                       │   awaiting        │
                       │   approval"       │
                       └──────────────────┘

Student Approval Process:
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   HOD/Admin     │    │   System         │    │   Student       │
│   Approves      │───▶│   Updates        │───▶│   Receives      │
│   Student       │    │   Status         │    │   Notification  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │   Email Sent:     │
                       │   "Your account   │
                       │   has been        │
                       │   approved"       │
                       └──────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │   HOD/Admin      │
                       │   Also Receives  │
                       │   Confirmation   │
                       └──────────────────┘
```

## Complaint Handling Flow

```
Complaint Submission Process:
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Student       │    │   System         │    │   HOD/Admin     │
│   Submits       │───▶│   Processes      │───▶│   Receives      │
│   Complaint     │    │   Complaint      │    │   Notification  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │   Email Sent:     │
                       │   "New complaint  │
                       │   submitted"      │
                       └──────────────────┘

Complaint Resolution Process:
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   HOD/Admin     │    │   System         │    │   Student       │
│   Resolves      │───▶│   Updates        │───▶│   Receives      │
│   Complaint     │    │   Status         │    │   Notification  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │   Email Sent:     │
                       │   "Your complaint  │
                       │   has been         │
                       │   resolved"       │
                       └──────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │   HOD/Admin      │
                       │   Also Receives  │
                       │   Confirmation   │
                       └──────────────────┘
```

## Complete Email Notification Matrix

| Event | Student | HOD (Class) | Admin | Email Template |
|-------|---------|-------------|-------|----------------|
| Student Registration | ❌ | ✅ | ✅ | `student_registration_pending` |
| Student Approval | ✅ | ✅ | ✅ | `student_approved` |
| Complaint Submission | ❌ | ✅ | ✅ | `complaint_submitted` |
| Complaint Resolution | ✅ | ✅ | ✅ | `complaint_resolved` |

## Email Template Structure

```
┌─────────────────────────────────────────┐
│              Email Header               │
│        Campus Care Branding             │
│         (Green Background)             │
└─────────────────────────────────────────┘
┌─────────────────────────────────────────┐
│              Content Area               │
│  • Professional greeting               │
│  • Highlighted information box          │
│  • Detailed event information           │
│  • Clear call-to-action                 │
└─────────────────────────────────────────┘
┌─────────────────────────────────────────┐
│              Footer                     │
│    Automated notification disclaimer    │
└─────────────────────────────────────────┘
```

## Technical Implementation

```
Email Sending Process:
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Event         │───▶│   Template       │───▶│   SMTP          │
│   Triggered     │    │   Engine         │    │   Transport     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │   Recipient      │
                       │   Selection      │
                       │   Logic          │
                       └──────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │   Email          │
                       │   Delivery       │
                       │   & Logging      │
                       └──────────────────┘
```

## Key Features

✅ **Complete Workflow Coverage**: Every step in both registration and complaint processes
✅ **Professional Templates**: Responsive HTML with Campus Care branding
✅ **Multi-Recipient Logic**: HOD (class-specific) + Admin notifications
✅ **Error Handling**: Graceful failure with logging
✅ **Testing Suite**: Comprehensive test script for validation
✅ **Documentation**: Complete setup and usage guide
✅ **Configuration**: Flexible environment-based setup
✅ **Security**: No sensitive data exposure in logs


