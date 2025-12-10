# Intelligence Report - Airtable Automation Setup

This guide explains how to set up Airtable Automations to trigger Intelligence Reports from the app.

## Prerequisites

1. Your app must be deployed and running (the webhook URL must be accessible)
2. You need the `AIRTABLE_AUTOMATION_SECRET` value from your Replit Secrets

## What is an Intelligence Report?

Intelligence Reports are **progress assessments** that analyze visit history and performance data. They can be generated in two modes:

1. **User-focused (Sales Rep Progress):** Analyze all visits/reports created by specific sales reps to assess their activity and performance.
2. **Account-focused (Account History):** Analyze all visits/reports for specific accounts to understand relationship progression.
3. **Combined:** Analyze both perspectives together.

## Airtable Table Setup

### Intelligence Report Table Fields

Ensure your "Intelligence Report" table in Airtable has these fields:

| Field Name | Type | Description |
|------------|------|-------------|
| Name | Single line text | Report identifier |
| Companies | Link to Companies | **Required** - Company for the report |
| Users for Report | Link to Users | *Optional* - Sales reps to analyze (for user-focused reports) |
| Accounts | Link to Accounts | *Optional* - Specific accounts to analyze (for account-focused reports) |
| Summary | Long text | AI-generated executive summary |
| Intelligence Report | Attachment | The generated PDF report |
| Produce Report | Checkbox | **Trigger field** - Check to generate report |
| Produced | Date | When the report was generated |
| Raw System Data | Long text | JSON data for system use |

**How it works:**
- Fill **Users for Report** to generate a Sales Rep Progress Report (analyzes their visit history)
- Fill **Accounts** to generate an Account History Report (analyzes visit history for those accounts)
- Fill **both** to generate a Combined Progress Report
- The system collects all visits, action items, brand mentions, and pricing data from the linked reports
- AI analyzes patterns, trends, wins, risks, and generates recommendations

## Setting Up the Airtable Automation

### Step 1: Create a New Automation

1. In Airtable, go to **Automations** tab
2. Click **Create automation**
3. Name it: "Trigger Intelligence Report"

### Step 2: Configure the Trigger

1. Choose trigger: **When a record matches conditions**
2. Select table: **Intelligence Report**
3. Set condition: **Produce Report** is **checked**
4. Add additional conditions:
   - **Companies** is not empty
   - **Users** is not empty

### Step 3: Add the Action

You have two options depending on what's available in your Airtable plan:

---

#### Option A: Run a Script (Recommended)

1. Add action: **Run a script**
2. Click **"Edit code"**

**Step 1: Create a Secret in Airtable**

1. Go to **Builder Hub > Secrets** (or click "Add new secret" in the script editor)
2. Create a secret named: `AUTOMATION_SECRET`
3. Set the value to match your `AIRTABLE_AUTOMATION_SECRET` from Replit

**Step 2: Add input variables** by clicking **"+ Add input variable"**:

| Variable Name | Value (select from trigger) |
|--------------|----------------------------|
| `recordId` | Record ID |

**Step 3: Paste this script:**

```javascript
// Get the input variables
let config = input.config();

// Your webhook URL (replace with your actual app URL)
let webhookURL = 'https://app.crunchospitality.com/api/internal/trigger-intelligence-report';

// Get secret securely from Airtable Secrets
let secret = await input.secret('INTELLIGENCE_AUTOMATION_SECRET');

// Build the payload - only recordId needed, the system reads Users for Report from the record
let payload = {
    recordId: config.recordId
};

// Send the request
let response = await fetch(webhookURL, {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'x-automation-secret': secret
    },
    body: JSON.stringify(payload)
});

// Log the result
if (response.ok) {
    console.log('Intelligence Report triggered successfully');
    let result = await response.json();
    console.log(result);
} else {
    console.log('Failed: ' + response.status + ' - ' + response.statusText);
}
```

**Replace the webhook URL** with your actual deployed app URL if different from `app.crunchospitality.com`

---

#### Option B: Send Webhook (if available)

If your Airtable plan includes the "Send webhook" action:

1. Add action: **Send webhook**
2. Configure:

**URL:**
```
https://your-app-url.replit.app/api/internal/trigger-intelligence-report
```

**Method:** POST

**Headers:**
```
Content-Type: application/json
x-automation-secret: YOUR_AIRTABLE_AUTOMATION_SECRET
```

**Body:**
```json
{
  "recordId": "{{Record ID}}",
  "companyId": "{{Companies}}",
  "userId": "{{Users}}"
}
```

**Important:** The secret must be sent in the `x-automation-secret` header, NOT in the body.

---

### Step 4: Test and Enable

1. Create a test record in Intelligence Report table
2. Fill in Companies and Users fields
3. Check the "Produce Report" checkbox
4. Watch the automation run
5. The report should be generated and attached within 30-60 seconds
6. The checkbox will automatically uncheck when complete

## How It Works

1. You create a record in the Intelligence Report table
2. Fill in the **Companies** and **Users** fields
3. Check the **Produce Report** checkbox
4. The automation triggers and calls your app's webhook
5. The app:
   - Validates the secret key
   - Fetches all accounts assigned to that user
   - Generates a consolidated intelligence report
   - Uploads the HTML report to Object Storage
   - Attaches the report to the Airtable record
   - Unchecks the "Produce Report" checkbox
   - Updates the "Produced" timestamp

## Troubleshooting

### Report not generating?

1. Check that Companies and Users fields are filled
2. Verify the automation is enabled in Airtable
3. Check the webhook URL is correct (use deployed URL, not localhost)
4. Verify the secret key matches between Airtable and Replit Secrets

### Error: "Company field must be filled"

The Companies field is empty. Link a company record before checking "Produce Report".

### Error: "User field must be filled"

The Users field is empty. Link a user record before checking "Produce Report".

### Error: "Unauthorized"

The secret key in your Airtable automation doesn't match the `AIRTABLE_AUTOMATION_SECRET` in Replit Secrets.

## Security Notes

- Never share the `AIRTABLE_AUTOMATION_SECRET` publicly
- The webhook endpoint is protected and requires the secret key
- Only users with access to your Airtable base can trigger reports
