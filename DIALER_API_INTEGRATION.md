# Dialer API Integration Guide

This document explains how to integrate your Twilio-based automatic dialer with the Training Booking Platform.

## Overview

The booking platform exposes three API endpoints that your dialer can use to:
1. Fetch all upcoming bookings for campaign creation
2. Get bookings that need reminder calls (1-2 hours before session)
3. Receive confirmation status updates from customer IVR responses

## Authentication

All dialer API endpoints require authentication using an API key passed in the request headers.

**Header Format:**
```
X-API-Key: your_api_key_here
```

The API key must be set as the environment variable `DIALER_API_KEY` in the booking platform.

## API Endpoints

### 1. Get All Upcoming Bookings

**Endpoint:** `GET /api/dialer/bookings`

**Purpose:** Fetch all confirmed upcoming bookings with complete details for creating dialer campaigns.

**Request:**
```bash
curl -X GET https://your-booking-platform.replit.app/api/dialer/bookings \
  -H "X-API-Key: your_api_key_here"
```

**Response:**
```json
[
  {
    "bookingId": "abc123-uuid",
    "customerName": "John Doe",
    "customerEmail": "john.doe@example.com",
    "customerPhone": "+15551234567",
    "customerCompany": "Acme Corp",
    "sessionType": "one-to-one",
    "trainingTopic": "Azuga UI (Portal for admin and fleet manager)",
    "date": "2025-11-15",
    "startTime": "10:00",
    "endTime": "11:00",
    "slotDateTime": "2025-11-15T10:00:00.000Z",
    "status": "confirmed",
    "createdAt": "2025-11-10T14:30:00.000Z"
  },
  {
    "bookingId": "def456-uuid",
    "customerName": "Jane Smith",
    "customerEmail": "jane.smith@example.com",
    "customerPhone": "+15559876543",
    "customerCompany": null,
    "sessionType": "group",
    "trainingTopic": null,
    "date": "2025-11-16",
    "startTime": "14:00",
    "endTime": "15:00",
    "slotDateTime": "2025-11-16T14:00:00.000Z",
    "status": "confirmed",
    "createdAt": "2025-11-11T09:15:00.000Z"
  }
]
```

**Response Fields:**
- `bookingId`: Unique booking identifier (use this for confirmation webhooks)
- `customerName`: Customer's full name
- `customerEmail`: Customer's email address
- `customerPhone`: Customer's phone number (E.164 format recommended)
- `customerCompany`: Customer's company (nullable)
- `sessionType`: Either "one-to-one" or "group"
- `trainingTopic`: Selected training topic (null for group sessions)
- `date`: Training session date (YYYY-MM-DD)
- `startTime`: Session start time (HH:MM)
- `endTime`: Session end time (HH:MM)
- `slotDateTime`: Full ISO datetime of session start
- `status`: Booking status ("confirmed")
- `createdAt`: When booking was created

**Notes:**
- Only returns confirmed bookings
- Only returns upcoming bookings (filters out past sessions)
- Results sorted by session datetime (earliest first)

---

### 2. Get Upcoming Reminders

**Endpoint:** `GET /api/dialer/upcoming-reminders`

**Purpose:** Fetch bookings that need reminder calls within the next 1-2 hours.

**Request:**
```bash
curl -X GET https://your-booking-platform.replit.app/api/dialer/upcoming-reminders \
  -H "X-API-Key: your_api_key_here"
```

**Response:**
```json
[
  {
    "bookingId": "abc123-uuid",
    "customerName": "John Doe",
    "customerEmail": "john.doe@example.com",
    "customerPhone": "+15551234567",
    "customerCompany": "Acme Corp",
    "sessionType": "one-to-one",
    "trainingTopic": "Azuga UI - Live maps",
    "date": "2025-11-11",
    "startTime": "15:30",
    "endTime": "16:00",
    "slotDateTime": "2025-11-11T15:30:00.000Z",
    "minutesUntilSession": 75,
    "status": "confirmed"
  }
]
```

**Additional Fields:**
- `minutesUntilSession`: Minutes until session starts (useful for IVR scripts)

**Time Window:**
- Returns bookings starting between 1 and 2 hours from current time
- Example: If called at 1:00 PM, returns sessions starting between 2:00 PM and 3:00 PM

**Recommended Usage:**
- Poll this endpoint every 15-30 minutes
- Create reminder campaigns for returned bookings
- Track which bookings have already received reminders to avoid duplicates

---

### 3. Receive Confirmation Status

**Endpoint:** `PATCH /api/dialer/confirmation`

**Purpose:** Webhook for dialer to report customer confirmation status from IVR responses.

**Request:**
```bash
curl -X PATCH https://your-booking-platform.replit.app/api/dialer/confirmation \
  -H "X-API-Key: your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "bookingId": "abc123-uuid",
    "action": "confirmed"
  }'
```

**Request Body:**
```json
{
  "bookingId": "abc123-uuid",
  "action": "confirmed"
}
```

**Action Types:**
- `confirmed` - Customer confirmed attendance
- `postpone_requested` - Customer wants to reschedule
- `cancelled` - Customer cancelled
- `no_answer` - No answer from customer

**Response:**
```json
{
  "success": true,
  "bookingId": "abc123-uuid",
  "action": "confirmed",
  "currentStatus": "confirmed",
  "message": "Confirmation received from dialer"
}
```

**Notes:**
- Currently acknowledges the confirmation for tracking purposes
- Future enhancement: Could update booking status or add confirmation tracking field

---

## Integration Flow

### Recommended Workflow

**1. Initial Campaign Creation:**
```
Your Dialer → GET /api/dialer/bookings
↓
Create campaigns for all upcoming bookings
Store bookingId for each campaign
```

**2. Automated Reminder Calls (Run every 15-30 minutes):**
```
Your Dialer → GET /api/dialer/upcoming-reminders
↓
Filter out bookings already called
↓
For each booking:
  - Call customer via Twilio
  - Play IVR: "You have training in X minutes. Press 1 to confirm, 2 to postpone"
  - Collect customer response
  ↓
  Send confirmation → PATCH /api/dialer/confirmation
```

**3. IVR Script Example:**
```
"Hello [customerName], this is a reminder about your upcoming [trainingTopic] 
training session scheduled for [time] today. 

Press 1 to confirm your attendance.
Press 2 to request postponement.
Press 3 to cancel.
```

---

## Example: Node.js Dialer Integration

```javascript
const BOOKING_API_URL = 'https://your-booking-platform.replit.app';
const API_KEY = process.env.BOOKING_API_KEY;

// Fetch bookings needing reminders
async function getReminders() {
  const response = await fetch(`${BOOKING_API_URL}/api/dialer/upcoming-reminders`, {
    headers: {
      'X-API-Key': API_KEY
    }
  });
  
  return await response.json();
}

// Send confirmation after IVR call
async function sendConfirmation(bookingId, action) {
  const response = await fetch(`${BOOKING_API_URL}/api/dialer/confirmation`, {
    method: 'PATCH',
    headers: {
      'X-API-Key': API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      bookingId,
      action
    })
  });
  
  return await response.json();
}

// Main reminder flow
async function processReminders() {
  const reminders = await getReminders();
  
  for (const booking of reminders) {
    console.log(`Calling ${booking.customerName} at ${booking.customerPhone}`);
    
    // Your Twilio call logic here
    const ivrResponse = await makeReminderCall(booking);
    
    // Send confirmation based on IVR response
    const action = mapIvrResponseToAction(ivrResponse);
    await sendConfirmation(booking.bookingId, action);
  }
}
```

---

## Security

1. **API Key Management:**
   - Store API key in environment variables (never hardcode)
   - Use different keys for development and production
   - Rotate keys periodically

2. **HTTPS Required:**
   - All API calls must use HTTPS
   - Never send API key over unencrypted connections

3. **Rate Limiting:**
   - Recommended: Poll upcoming-reminders endpoint every 15-30 minutes
   - Avoid excessive API calls

---

## Error Handling

**401 Unauthorized:**
```json
{
  "error": "Unauthorized: Invalid API key"
}
```
→ Check your API key is correct and set in headers

**404 Not Found:**
```json
{
  "error": "Booking not found"
}
```
→ Booking may have been cancelled or doesn't exist

**500 Server Error:**
```json
{
  "error": "Failed to fetch bookings for dialer"
}
```
→ Server error, retry with exponential backoff

---

## Timezone Considerations

- All times are in **Pacific Time (PT)**
- `slotDateTime` is in ISO 8601 format with UTC offset
- Your dialer should handle timezone conversion if needed

---

## Testing

**Test with curl:**
```bash
# 1. Set your API key
export API_KEY="your_test_api_key"

# 2. Test upcoming bookings endpoint
curl -X GET https://your-booking-platform.replit.app/api/dialer/bookings \
  -H "X-API-Key: $API_KEY"

# 3. Test upcoming reminders endpoint
curl -X GET https://your-booking-platform.replit.app/api/dialer/upcoming-reminders \
  -H "X-API-Key: $API_KEY"

# 4. Test confirmation webhook
curl -X PATCH https://your-booking-platform.replit.app/api/dialer/confirmation \
  -H "X-API-Key: $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"bookingId": "test-id", "action": "confirmed"}'
```

---

## Support & Questions

For issues or questions about the API integration, contact the platform administrator.

**API Version:** 1.0
**Last Updated:** November 2025
