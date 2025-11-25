# iOS App Store Submission Guide

This guide explains how to build and submit Spirit Sales Companion to the Apple App Store.

## How It Works

This app is a **native iOS wrapper** around your live web app at `https://app.crunchospitality.com`. The iOS app loads your production website inside a native container, giving users an App Store experience while you maintain a single codebase.

**Benefits:**
- Single codebase for web and mobile
- Real-time updates without App Store approval
- Native app icon on home screen
- Full-screen experience without Safari UI

## Prerequisites

1. **Mac computer** with macOS Monterey or later
2. **Xcode 14+** installed from the Mac App Store
3. **Apple Developer Account** ($99/year) - https://developer.apple.com
4. **CocoaPods** installed: `sudo gem install cocoapods`

## App Configuration

- **App Name:** Spirit Sales Companion
- **Bundle ID:** com.crunchospitality.spiritsales
- **Server URL:** https://app.crunchospitality.com (live site)
- **URL Scheme:** spiritsales://

## Build Steps

### 1. Clone the Project to Your Mac

```bash
git clone <your-repo-url>
cd <project-folder>
npm install
```

### 2. Build the Web App

```bash
npm run build
```

### 3. Sync Capacitor

```bash
npx cap sync ios
```

### 4. Install iOS Dependencies

```bash
cd ios/App
pod install
cd ../..
```

### 5. Open in Xcode

```bash
npx cap open ios
```

### 6. Configure Signing in Xcode

1. Select the **App** target in the project navigator
2. Go to **Signing & Capabilities** tab
3. Select your **Team** (your Apple Developer account)
4. Xcode will automatically create provisioning profiles

### 7. Add App Icons

Replace the placeholder icons in:
```
ios/App/App/Assets.xcassets/AppIcon.appiconset/
```

Required sizes:
- 20x20, 29x29, 40x40, 58x58, 60x60, 76x76, 80x80, 87x87
- 120x120, 152x152, 167x167, 180x180, 1024x1024

Use a tool like https://appicon.co to generate all sizes from a single 1024x1024 image.

### 8. Add Launch Screen

Edit `ios/App/App/Base.lproj/LaunchScreen.storyboard` in Xcode to customize your splash screen.

### 9. Test on Device

1. Connect your iPhone via USB
2. Select your device in Xcode's device dropdown
3. Click **Run** (play button) or press Cmd+R

### 10. Archive for App Store

1. In Xcode menu: **Product > Archive**
2. Wait for the build to complete
3. In the Organizer window, click **Distribute App**
4. Choose **App Store Connect**
5. Follow the prompts to upload

## App Store Connect Setup

1. Go to https://appstoreconnect.apple.com
2. Create a new app with bundle ID: `com.crunchospitality.spiritsales`
3. Fill in app metadata:
   - App name, description, keywords
   - Screenshots (required for each device size)
   - App icon (1024x1024)
   - Privacy policy URL
   - Support URL
4. Submit for review

## Required Screenshots

For iPhone:
- 6.7" (iPhone 14 Pro Max): 1290 x 2796 pixels
- 6.5" (iPhone 11 Pro Max): 1284 x 2778 pixels
- 5.5" (iPhone 8 Plus): 1242 x 2208 pixels

For iPad (if supporting):
- 12.9" iPad Pro: 2048 x 2732 pixels

## Privacy Policy Requirements

Your app collects:
- User email (for authentication)
- Menu uploads (for AI analysis)
- Location data (for region selection)

You'll need a privacy policy URL that discloses this data collection.

## Common Issues

### "Signing for App requires a development team"
- Go to Signing & Capabilities and select your team

### "No provisioning profiles found"
- Xcode will create them automatically when you select a team

### CocoaPods errors
- Run `pod repo update` then `pod install` again

## Updating the App

After making changes to the web app:

```bash
npm run build
npx cap sync ios
```

Then rebuild in Xcode.

## Useful Commands

```bash
# Build web app
npm run build

# Sync to iOS
npx cap sync ios

# Open in Xcode
npx cap open ios

# Update Capacitor
npx cap update ios
```
