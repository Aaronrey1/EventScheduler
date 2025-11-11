# Connecting Unpublished Replit Projects

## Overview

Since your dialer is an **unpublished Replit project**, you can still integrate it with this booking platform. Here's how to connect two Replit projects during development.

## Development Integration Setup

### Option 1: Use Development URLs (Recommended for Testing)

Each Replit project has a development URL even before publishing:

**Your Booking Platform URL:**
```
https://<repl-name>.<username>.repl.co
```

**Your Dialer Project URL:**
```
https://<dialer-repl-name>.<username>.repl.co
```

**Example:**
- Booking Platform: `https://training-booking.myusername.repl.co`
- Dialer: `https://auto-dialer.myusername.repl.co`

### Step-by-Step Integration

#### 1. In Your Dialer Project

Add the booking platform URL as an environment variable:

```javascript
// In your dialer's .env or Replit Secrets
BOOKING_API_URL=https://training-booking.myusername.repl.co
BOOKING_API_KEY=your_api_key_here
```

#### 2. In Your Dialer Code

```javascript
// dialer/src/bookingIntegration.js

const BOOKING_API_URL = process.env.BOOKING_API_URL;
const API_KEY = process.env.BOOKING_API_KEY;

async function fetchUpcomingReminders() {
  try {
    const response = await fetch(`${BOOKING_API_URL}/api/dialer/upcoming-reminders`, {
      headers: {
        'X-API-Key': API_KEY
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const bookings = await response.json();
    console.log(`Found ${bookings.length} bookings needing reminders`);
    return bookings;
  } catch (error) {
    console.error('Error fetching reminders:', error);
    return [];
  }
}

async function sendConfirmation(bookingId, action) {
  try {
    const response = await fetch(`${BOOKING_API_URL}/api/dialer/confirmation`, {
      method: 'PATCH',
      headers: {
        'X-API-Key': API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ bookingId, action })
    });
    
    const result = await response.json();
    console.log('Confirmation sent:', result);
    return result;
  } catch (error) {
    console.error('Error sending confirmation:', error);
    return null;
  }
}

module.exports = {
  fetchUpcomingReminders,
  sendConfirmation
};
```

#### 3. Create a Scheduled Job in Your Dialer

```javascript
// dialer/src/reminderScheduler.js

const { fetchUpcomingReminders, sendConfirmation } = require('./bookingIntegration');
const { makeReminderCall } = require('./twilioService');

// Run this every 15 minutes
async function processReminders() {
  console.log('Checking for bookings needing reminders...');
  
  const bookings = await fetchUpcomingReminders();
  
  for (const booking of bookings) {
    console.log(`Processing reminder for ${booking.customerName}`);
    
    try {
      // Make Twilio call
      const callResult = await makeReminderCall({
        to: booking.customerPhone,
        customerName: booking.customerName,
        trainingTopic: booking.trainingTopic || 'group training',
        sessionTime: booking.startTime,
        minutesUntil: booking.minutesUntilSession
      });
      
      // Send confirmation based on customer response
      if (callResult.customerResponse) {
        await sendConfirmation(booking.bookingId, callResult.customerResponse);
      }
    } catch (error) {
      console.error(`Failed to process reminder for ${booking.bookingId}:`, error);
    }
  }
}

// Schedule to run every 15 minutes
setInterval(processReminders, 15 * 60 * 1000);

// Run immediately on start
processReminders();
```

---

## Option 2: Both Projects Running Locally

If both projects are in development, they can communicate directly:

1. **Booking Platform** runs on: `http://localhost:5000` (or your dev port)
2. **Dialer** runs on: `http://localhost:3000` (or your dev port)

**In dialer:**
```javascript
const BOOKING_API_URL = process.env.NODE_ENV === 'production' 
  ? 'https://training-booking.myusername.repl.co'
  : 'http://localhost:5000';
```

---

## Testing the Integration

### 1. Test API Connection

Create a test script in your dialer:

```javascript
// dialer/test/testBookingAPI.js

async function testConnection() {
  const BOOKING_API_URL = 'https://your-booking-platform.repl.co';
  const API_KEY = 'your_api_key_here';
  
  console.log('Testing booking API connection...');
  
  try {
    // Test 1: Fetch all bookings
    console.log('\n1. Fetching all upcoming bookings...');
    const response1 = await fetch(`${BOOKING_API_URL}/api/dialer/bookings`, {
      headers: { 'X-API-Key': API_KEY }
    });
    const bookings = await response1.json();
    console.log(`✓ Found ${bookings.length} bookings`);
    
    // Test 2: Fetch reminders
    console.log('\n2. Fetching upcoming reminders...');
    const response2 = await fetch(`${BOOKING_API_URL}/api/dialer/upcoming-reminders`, {
      headers: { 'X-API-Key': API_KEY }
    });
    const reminders = await response2.json();
    console.log(`✓ Found ${reminders.length} reminders`);
    
    // Test 3: Send test confirmation (using a real bookingId)
    if (bookings.length > 0) {
      console.log('\n3. Testing confirmation webhook...');
      const testBookingId = bookings[0].bookingId;
      const response3 = await fetch(`${BOOKING_API_URL}/api/dialer/confirmation`, {
        method: 'PATCH',
        headers: {
          'X-API-Key': API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          bookingId: testBookingId,
          action: 'confirmed'
        })
      });
      const result = await response3.json();
      console.log('✓ Confirmation test:', result);
    }
    
    console.log('\n✅ All tests passed!');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testConnection();
```

Run: `node test/testBookingAPI.js`

---

## Twilio IVR Example

Here's how to structure your Twilio IVR call:

```javascript
// dialer/src/twilioService.js

const twilio = require('twilio');
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

async function makeReminderCall(booking) {
  const { to, customerName, trainingTopic, sessionTime, minutesUntil } = booking;
  
  try {
    const call = await client.calls.create({
      to,
      from: process.env.TWILIO_PHONE_NUMBER,
      url: `${process.env.DIALER_BASE_URL}/ivr/reminder?bookingId=${booking.bookingId}`,
      statusCallback: `${process.env.DIALER_BASE_URL}/ivr/status`,
      statusCallbackEvent: ['completed']
    });
    
    console.log(`Call initiated: ${call.sid}`);
    return { callSid: call.sid };
  } catch (error) {
    console.error('Twilio call failed:', error);
    throw error;
  }
}

// IVR endpoint handler (Express route in your dialer)
app.post('/ivr/reminder', async (req, res) => {
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const twiml = new VoiceResponse();
  const bookingId = req.query.bookingId;
  
  // Fetch booking details
  const booking = await getBookingFromCache(bookingId);
  
  twiml.say({
    voice: 'alice'
  }, `Hello ${booking.customerName}, this is a reminder about your ${booking.trainingTopic} training session in ${booking.minutesUntil} minutes.`);
  
  const gather = twiml.gather({
    numDigits: 1,
    action: `/ivr/handle-response?bookingId=${bookingId}`,
    method: 'POST'
  });
  
  gather.say({
    voice: 'alice'
  }, 'Press 1 to confirm your attendance. Press 2 to request postponement. Press 3 to cancel.');
  
  res.type('text/xml');
  res.send(twiml.toString());
});

// Handle customer response
app.post('/ivr/handle-response', async (req, res) => {
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const twiml = new VoiceResponse();
  const bookingId = req.query.bookingId;
  const digit = req.body.Digits;
  
  let action;
  let message;
  
  if (digit === '1') {
    action = 'confirmed';
    message = 'Thank you for confirming. We look forward to seeing you at the training session.';
  } else if (digit === '2') {
    action = 'postpone_requested';
    message = 'Your postponement request has been noted. A trainer will contact you shortly to reschedule.';
  } else if (digit === '3') {
    action = 'cancelled';
    message = 'Your training session has been cancelled. Thank you.';
  } else {
    twiml.say('Invalid input. Goodbye.');
    res.type('text/xml');
    res.send(twiml.toString());
    return;
  }
  
  // Send confirmation to booking platform
  await sendConfirmation(bookingId, action);
  
  twiml.say({ voice: 'alice' }, message);
  twiml.hangup();
  
  res.type('text/xml');
  res.send(twiml.toString());
});

module.exports = { makeReminderCall };
```

---

## When You Publish

Once you're ready to publish either project:

### Publishing This Booking Platform:
1. Click "Publish" in Replit
2. Your published URL becomes: `https://training-booking.replit.app` (or custom domain)
3. Update the `BOOKING_API_URL` in your dialer's secrets

### Publishing Your Dialer:
1. Click "Publish" in Replit
2. Your dialer's published URL becomes: `https://auto-dialer.replit.app`
3. Update Twilio webhook URLs to point to published URL

---

## Architecture Diagram

```
┌─────────────────────────────┐
│   Customer Books Training   │
│  (Booking Platform - This)  │
└──────────────┬──────────────┘
               │
               │ API Call (every 15 min)
               ▼
┌─────────────────────────────┐
│  Your Dialer Project        │
│  (Unpublished Repl)         │
│                             │
│  GET /api/dialer/           │
│      upcoming-reminders     │
└──────────────┬──────────────┘
               │
               │ For each booking
               ▼
┌─────────────────────────────┐
│  Twilio Voice API           │
│  Makes IVR Call             │
└──────────────┬──────────────┘
               │
               │ Customer Response
               ▼
┌─────────────────────────────┐
│  Your Dialer Webhook        │
│  /ivr/handle-response       │
└──────────────┬──────────────┘
               │
               │ PATCH /api/dialer/confirmation
               ▼
┌─────────────────────────────┐
│  Booking Platform           │
│  Records Confirmation       │
└─────────────────────────────┘
```

---

## Troubleshooting

**Error: "Unauthorized: Invalid API key"**
→ Make sure `DIALER_API_KEY` is set in THIS booking platform's secrets
→ Make sure your dialer is sending the same key in the `X-API-Key` header

**Error: "Failed to fetch"**
→ Check that the booking platform is running (workflow status)
→ Verify the URL is correct (use the .repl.co URL for unpublished)
→ Check CORS if calling from browser (API endpoints should work fine from server-to-server)

**No bookings returned**
→ Make sure you have confirmed bookings in the system
→ Check that bookings are scheduled in the future (past bookings are filtered out)

---

## Next Steps

1. ✅ Set up `DIALER_API_KEY` secret in THIS booking platform
2. ✅ Get the development URL of this booking platform
3. ✅ Add `BOOKING_API_URL` and `BOOKING_API_KEY` to your dialer's secrets
4. ✅ Create test script in your dialer to verify API connection
5. ✅ Implement Twilio IVR flow for reminder calls
6. ✅ Set up scheduled job to poll `/api/dialer/upcoming-reminders` every 15 minutes
7. ✅ Test end-to-end flow with a real booking

You don't need to publish anything to test the integration! Both projects can communicate using their .repl.co development URLs.
