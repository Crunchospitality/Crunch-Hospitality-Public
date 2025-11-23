# Airtable Setup Guide

This app integrates with your Airtable base to store accounts and visit reports.

## Required Airtable Fields

### Accounts Table
**Required existing fields:**
- ✅ Name (Single line text)
- ✅ Select (Single select) - Used for account type
- ✅ Website (URL)
- ✅ Instagram (Single line text)
- ✅ Facebook (Single line text)
- ✅ Company (Link to Companies table)
- ✅ User (Link to Users table)
- ✅ Reports (Link to Reports table)

**Optional fields (recommended):**
- 📅 **Last Visit** (Date field) - Automatically updated when a visit is created
- 📍 **Location** (Single select: "florida" or "costa-rica") - Used for filtering accounts by region

### Reports Table
**Required existing fields:**
- ✅ Name (Single line text)
- ✅ Account (Link to Accounts table)
- ✅ Company (Link to Companies table)
- ✅ Sales Rep (Link to Users table)
- ✅ Created At (Created time)
- ✅ Updated At (Last modified time)

**REQUIRED NEW FIELD - Please add this:**
- ⚠️ **Report Data** (Long text field)
  - This field will store the complete AI analysis data as JSON
  - To add: Click the "+" button in your Reports table → Select "Long text" → Name it exactly "Report Data"

## How It Works

1. **Accounts**: Your clients import their accounts from their CRM into Airtable (via CSV import or Softr interface)
2. **Mobile App**: Sales reps select an existing account and upload menus
3. **AI Analysis**: The app generates a sales pitch and stores it in the Reports table
4. **Softr Dashboard**: Your clients view all reports in their Softr portal

## Location Handling

Currently, all accounts default to "florida" location. To support multiple locations:
- Option 1: Add a "Location" field to the Accounts table
- Option 2: Link accounts to Companies and derive location from the company

## Current Limitations

- **Company Documents**: Sales materials (product catalogs) are stored locally on the Replit server, not in Airtable
- **Last Visit**: Not currently updated in Airtable (could be calculated from Reports table)
- **Location Filtering**: Defaults to florida unless you add a Location field
