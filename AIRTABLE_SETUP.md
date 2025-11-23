# Airtable Setup Guide

This app integrates with your Airtable base to store accounts, visit reports, and user authentication for sales representatives.

## Required Airtable Tables

### 1. Users Table
**Purpose**: Stores authentication and profile information for sales representatives.

**Required Fields:**
- ✅ `Email` (Email) - User's email address (must be unique)
- ✅ `Password Hash` (Single line text) - Bcrypt-hashed password (auto-generated on first login)
- ✅ `Setup Code` (Single line text) - One-time code for password setup (admin-generated)
- ✅ `Name` (Single line text) - User's full name
- ✅ `Role` (Single select) - User role (Sales Rep, Manager, Admin)
- ✅ `Active` (Single select) - User status with options "Active" and "Suspended" (users must be set to "Active" to log in)

**Optional Fields:**
- 📋 `Company` (Link to Companies table) - Link to company record

**Important Notes:**
- **Do NOT manually edit the Password Hash field** - passwords are automatically hashed using bcrypt
- **Setup Code workflow**: Admin generates a one-time code → User enters code to set password → Code is automatically cleared after use
- **Active field**: Must be a Single select field with options "Active" and "Suspended" - only users set to "Active" can log in
- Email addresses must be unique across all users

**Example User Record (Before Password Setup):**
```
Email: john@distributor.com
Password Hash: (empty - user hasn't set password yet)
Setup Code: A3F9C27B5E81 (admin-generated 12-character code)
Name: John Smith
Role: Sales Rep
Active: Active (set to "Active" to allow login)
Company: [Link to company record]
```

**Example User Record (After Password Setup):**
```
Email: john@distributor.com
Password Hash: $2b$10$... (auto-generated after user sets password)
Setup Code: (empty - cleared after password was set)
Name: John Smith
Role: Sales Rep
Active: Active (set to "Active" to allow login)
Company: [Link to company record]
```

### 2. Accounts Table
**Purpose**: Stores information about bars, restaurants, and other client accounts.

**Required Fields:**
- ✅ `Name` (Single line text) - Account/business name
- ✅ `Select` (Single select) - Account type (Restaurant, Bar, Hotel, etc.)

**Optional Fields:**
- 🌐 `Website` (URL) - Client's website
- 📱 `Instagram` (Single line text) - Instagram handle or URL
- 📘 `Facebook` (Single line text) - Facebook page name or URL
- 📅 `Last Visit` (Date) - Automatically updated when a visit is created
- 🔗 `Company` (Link to Companies table)
- 👤 `User` (Link to Users table)
- 📊 `Reports` (Link to Reports table)

### 3. Reports Table
**Purpose**: Stores AI-generated sales pitch reports from menu analysis.

**Required Fields:**
- ✅ `Name` (Single line text) - Auto-generated report identifier
- ✅ `Account` (Link to Accounts table) - Which account this report is for
- ✅ `Report Data` (Long text) - Complete AI analysis stored as JSON
- ✅ `Company` (Link to Companies table) - Company that owns this account
- ✅ `Sales Rep` (Link to Users table) - Rep who created this report

**Auto-Generated Fields:**
- 📅 `Created At` (Created time)
- 🔄 `Updated At` (Last modified time)

**IMPORTANT**: The `Report Data` field must be a **Long text** field to store the complete JSON analysis. To add it:
1. Open your Reports table in Airtable
2. Click the "+" button to add a new field
3. Select "Long text" field type
4. Name it exactly **"Report Data"**

## Authentication Flow

### First-Time User Setup (Recommended)
This is the secure, recommended approach for setting up new users:

1. **Admin creates user record in Airtable**:
   - Add record to Users table
   - Fill in: Email, Name, Role
   - Check the Active checkbox
   - Leave Password Hash and Setup Code empty

2. **Admin generates setup code**:
   - Log in to the app as an Admin user
   - Go to Admin Tools (bottom navigation)
   - Enter the new user's email
   - Click "Generate Setup Code"
   - A 12-character code (e.g., "A3F9C27B5E81") is generated and saved to Airtable
   - **Share this code securely** with the user via your preferred method (email, Slack, etc.)
   - **Security Note**: Codes should be used promptly and kept confidential

3. **User sets their password**:
   - User tries to login with their email (any password will work at this stage)
   - App detects no password is set and shows message to contact admin
   - User goes to `/set-password` page
   - Enters their email, the setup code, and chooses a password
   - Password is hashed and saved, setup code is cleared
   - User is automatically logged in

### How Login Works (After Setup)
1. Sales reps open the mobile app
2. They log in with their email and password (stored in Users table)
3. The app checks:
   - Email exists in Users table
   - Password hash matches (using bcrypt verification)
   - User's Active checkbox is checked
4. If all checks pass, user is logged in with a session

### Alternative: Manual Password Hash Setup (Not Recommended)
If you prefer to skip the setup code workflow:
1. Add a record to the Users table
2. Set Name, Email, Role, and check Active
3. Generate a bcrypt hash externally:
   - Use an online bcrypt generator (search "bcrypt generator")
   - Hash the desired password with cost factor 10
   - Paste the hash into the Password Hash field
4. User can now login with that password

**Note**: The setup code workflow is more secure because:
- Admins never see user passwords
- Codes are one-time use only
- Codes are automatically cleared after use
- Users choose their own passwords

## Multi-Tenant Architecture

This application is designed for multi-tenant SaaS use:

1. **Clients** (distributors/suppliers) import their CRM data into Airtable
2. **Softr Portal** provides admin dashboards for clients to view reports
3. **This Replit App** serves as the mobile sales tool for field representatives
4. **Sales Reps** (Users table) log in to create visit reports for client accounts

## How Data Flows

1. **Account Import**: Clients import their accounts from CRM → Airtable Accounts table
2. **Sales Visit**: Rep logs in → selects account → uploads menus → AI generates pitch
3. **Report Storage**: Complete analysis saved to Reports table (linked to Account, Company, Sales Rep)
4. **Dashboard View**: Clients view reports in their Softr portal

## Location and Language Settings

- **Location**: App is now U.S./English only (previously supported Costa Rica/Florida)
- **Language**: All AI analysis is generated in English
- **No Location Field Required**: Location field removed from Accounts table

## Company Documents (Local Storage)

**Important**: Company sales materials (product catalogs, spec sheets) are stored **locally on the Replit server**, NOT in Airtable.

These documents are:
- Uploaded via the Documents tab in the app
- Stored in the server's uploads directory
- Referenced during AI analysis to make product recommendations
- NOT synced to Airtable (they remain in local storage)

## Current Limitations

- **No Password Reset**: Users cannot reset passwords through the app yet (must contact admin for new setup code)
- **No User Self-Registration**: New users must be added manually to Airtable
- **Admin Access Required**: Only users with Role="Admin" can generate setup codes
- **⚠️ Rate Limiting**: No rate limiting on password setup endpoint - for production, add request throttling to prevent brute-force attacks
- **Setup Code Security**: Codes should be used promptly and kept confidential. For maximum security in production, implement code expiry (24-48 hours)
- **⚠️ Session Storage (CRITICAL for Production)**: Currently using MemoryStore which is **UNSAFE** for production
  - **Sessions will be lost** on server restart
  - **Cannot scale** across multiple server instances
  - **Only suitable for development/testing**
  - **For production**: Must replace with Redis (connect-redis) or PostgreSQL (connect-pg-simple)
  - See server/index.ts for implementation notes
- **Company Documents**: Not synced to Airtable (local storage only)

## Troubleshooting

### Users Cannot Log In
- **Check that Active field is set to "Active"** (not "Suspended") in Users table
- Verify email is correct (case-sensitive)
- If new user:
  - Check that Setup Code field has a valid code (12 characters)
  - User should use `/set-password` page to set their password
- If existing user:
  - Ensure Password Hash field contains a valid bcrypt hash
  - Check that Setup Code field is empty (cleared after password setup)
- Check that Role is set to a valid option

### Setup Code Issues
- **Invalid setup code error**: Code may have been used already or typed incorrectly
  - Admin needs to generate a new code
  - Codes are case-insensitive
  - Codes are 12 characters long
- **Password already set error**: User already has a password, should use login page instead
- **Security Best Practices**:
  - Setup codes should be used within 24-48 hours of generation
  - Share codes through secure channels only
  - If a code is compromised, admin should generate a new one
  - For production deployments, implement rate limiting on the setup endpoint

### Reports Not Appearing
- Verify Reports table has "Report Data" field (Long text type)
- Check that Account link is established
- Ensure Company and Sales Rep links are present

### Airtable Connection Issues
- Verify AIRTABLE_PAT secret is set correctly
- Check that AIRTABLE_BASE_ID matches your base
- Ensure all required fields exist in Airtable tables
