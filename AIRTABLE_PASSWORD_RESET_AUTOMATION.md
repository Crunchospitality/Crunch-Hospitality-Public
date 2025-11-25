# Airtable Password Reset Automation Setup

This guide explains how to set up an Airtable Automation to send password reset emails to users automatically.

## Overview

When a user requests a password reset:
1. The app generates a 12-character reset code
2. The code is saved to the user's `Setup Code` field in Airtable
3. An Airtable Automation detects this change and sends an email with the reset code
4. The user enters the code at `/set-password` to create a new password

## Step-by-Step Setup

### Step 1: Open Airtable Automations

1. Go to your Airtable base
2. Click **"Automations"** in the top navigation
3. Click **"+ Create automation"**

### Step 2: Set Up the Trigger

1. Name the automation: **"Send Password Reset Email"**
2. Click **"Add a trigger"**
3. Select **"When record matches conditions"** (or "When record updated")
4. Configure:
   - **Table**: Users
   - **View**: (leave as all records)
   - **Condition**: When `Setup Code` is not empty

### Step 3: Add the Email Action

1. Click **"+ Add action"**
2. Select **"Send email"**
3. Configure the email:

**To:** Click the blue `+` button and select `Email` field from the trigger record

**Subject:**
```
Your Crunch Hospitality Password Reset Code
```

**Message:**
```
Hi {Name},

You requested a password reset for your Crunch Hospitality account.

Your reset code is: {Setup Code}

To reset your password:
1. Go to https://app.crunchospitality.com/set-password
2. Enter your email address
3. Enter the reset code above
4. Create your new password

This code will expire once used.

If you didn't request this reset, please ignore this email or contact your administrator.

Best regards,
Crunch Hospitality Team
```

Replace `{Name}` and `{Setup Code}` with the dynamic field values by clicking the blue `+` button in the email composer.

### Step 4: Test the Automation

1. Click **"Test automation"**
2. Select a test user record that has a Setup Code
3. Verify the email is sent correctly

### Step 5: Turn On the Automation

1. Toggle the automation to **"On"**
2. The automation will now run automatically when users request password resets

## Important Notes

- **Email Sender**: Airtable sends emails from `automations@airtable.com`. You cannot customize this sender address in the basic plan.
- **Rate Limits**: Airtable has automation run limits based on your plan. Monitor usage if you have many users.
- **Security**: The reset code is cleared when the user sets their new password, so the automation won't trigger again for the same code.

## Troubleshooting

### Email not received?
- Check the user's spam/junk folder
- Verify the Email field contains a valid email address
- Check Airtable's automation run history for errors

### Automation not triggering?
- Ensure the automation is turned ON
- Check that the trigger condition matches (Setup Code is not empty)
- Verify the Users table name matches exactly

## Alternative: Admin-Assisted Reset

If you prefer not to set up the automation, admins can still reset passwords manually:
1. Admin goes to Admin Tools page
2. Enters user's email in "Reset User Password" section
3. Shares the generated code with the user directly
