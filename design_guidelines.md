# Design Guidelines: Crunch Hospitality Sales Companion App

## Design Approach

**Selected Approach**: Premium Utility with Dark Theme
- **Primary Reference**: American Airlines app (dark premium aesthetic)
- **Supporting References**: Linear (clean efficiency), Notion (document handling)
- **Rationale**: Field sales tool requiring professional credibility with luxury brand associations. Dark theme reduces eye strain during extended field use while conveying premium positioning.

## Core Design Principles

1. **Premium Mobile Utility**: Sophisticated dark interface that signals quality while maintaining field productivity
2. **High Contrast Hierarchy**: White/blue/gold on black creates instant scannable information layers
3. **Elevated Card System**: Dark gray cards floating on pure black convey depth and organization
4. **Gold Status Indicators**: Premium accounts, top recommendations, and achievements use amber/gold accents

## Typography System

**Font Family**: Inter via Google Fonts CDN
- **Headlines**: 700 weight, 1.75rem - 2rem, white (#FFFFFF)
- **Subheadings**: 600 weight, 1.125rem - 1.25rem, white (#FFFFFF)
- **Body Text**: 400 weight, 1rem, 1.6 line-height, light gray (#E5E5E5)
- **Secondary Text**: 400 weight, 0.875rem, medium gray (#9CA3AF)
- **Labels**: 600 weight, 0.75rem, uppercase, gray (#6B7280)
- **Action Text**: 600 weight, 1rem, bright blue (#0EA5E9) or white on blue background

## Color System

**Foundation**:
- Pure Black: `#000000` (main background)
- Elevated Cards: `#1A1A1A` (dark gray cards)
- Card Borders: `#2A2A2A` (subtle separation)

**Accent Colors**:
- Primary Blue: `#0EA5E9` (buttons, links, active states, icons)
- Premium Gold: `#F59E0B` (VIP accounts, featured recommendations, achievements)
- Success Green: `#10B981` (confirmations, completed actions)
- Alert Red: `#EF4444` (errors, urgent items)

**Text Hierarchy**:
- Primary: `#FFFFFF` (headlines, key info)
- Secondary: `#E5E5E5` (body text)
- Tertiary: `#9CA3AF` (metadata, timestamps)
- Disabled: `#4B5563` (inactive states)

## Layout System

**Spacing Primitives**: Tailwind units of 3, 4, 6, 8, 12, 16
- Card padding: `p-4` mobile, `p-6` tablet
- Section spacing: `space-y-6` for vertical rhythm
- Card gaps: `gap-4` for grids
- Safe area padding: `pb-20` for bottom nav clearance

## Component Library

### Bottom Navigation (5 Tabs)
Fixed position navigation with icons and labels:
- **Accounts**: Building/users icon - account management
- **Upload**: Cloud upload icon - document capture
- **Pitch**: Lightbulb icon - AI recommendations
- **Library**: Book icon - reference materials  
- **Profile**: User icon - settings and stats
- Active state: Bright blue icon + label, inactive: medium gray
- Tab height: `h-16`, icon size: 24px, label: 0.75rem

### Card Components

**Elevated Account Cards**:
- Dark gray background `#1A1A1A`
- Subtle border `#2A2A2A`
- Corner radius: `rounded-xl` (12px)
- Inner padding: `p-5`
- Gold star/crown icon for premium accounts (top-right)
- Account name: white, bold, 1.125rem
- Last visit: gray, 0.875rem, with calendar icon
- Trailing blue chevron for navigation

**Document Upload Cards**:
- Dashed border `border-2 border-dashed` in dark gray
- Large blue upload icon (48px) centered
- "Tap to upload" text in light gray
- Accepted formats badge in corner
- Upload progress: blue progress bar with percentage

**Pitch Recommendation Cards**:
- Dark gray elevated card
- Product name header: white, bold
- Spirit type badge: blue background, white text, pill shape
- Key talking points: bulleted list, light gray text
- Gold "Top Pick" badge for premium recommendations
- Blue "Copy Pitch" button with clipboard icon

### List Components

**Account List Items**:
- Two-line layout on dark background
- Account name: white, 1rem, bold
- Metadata row: gray icons + text (location, last visit, status)
- Gold VIP badge inline for premium accounts
- Blue chevron trailing
- Separator: thin dark gray line `#2A2A2A`

**Visit History Timeline**:
- Vertical blue line connector
- Date markers: white text on blue circles
- Summary preview cards: dark gray, attached to timeline
- Timestamp: gray, small caps

### Action Components

**Primary Buttons**:
- Bright blue background `#0EA5E9`
- White text, 600 weight
- Full-width mobile `w-full`, height `h-12`
- Corner radius: `rounded-lg`
- Icon + text combinations
- Blurred background when over images

**Secondary Buttons**:
- Dark gray background with blue border
- Blue text
- Same dimensions as primary

**Icon Grids** (Quick Actions):
- 3 columns on mobile, 4 on tablet
- Square tiles `aspect-square`
- Dark gray background
- Blue icon (32px) centered above
- White label below, 0.875rem
- Rounded corners `rounded-lg`

### Document Viewer

**Reference Library Grid**:
- 2 columns mobile, 3 tablet
- Dark gray cards
- Document thumbnail or icon (blue tint)
- Title: white, truncated
- Category badge: blue pill
- Updated timestamp: gray
- Download icon: blue

**PDF Viewer Modal**:
- Full-screen pure black overlay
- Top bar: white close button, share/download in blue
- Pinch-to-zoom enabled
- Page controls: blue

### Input Components

**Search Bars**:
- Dark gray background `#1A1A1A`
- Rounded `rounded-full`
- Blue search icon prefix
- White placeholder text
- Blue focus border

**Form Inputs**:
- Dark gray background
- Bottom border: gray default, blue focus
- Floating labels: gray to blue on focus
- White input text
- Error states: red border with message

## Page Structures

### Home/Accounts Screen
- Top bar: "Accounts" title white, filter icon blue
- Search bar below header
- Stats cards: 3-column grid with blue icons (visits, revenue, active accounts)
- Recent accounts list: grouped sections "Today", "This Week", "Earlier"
- Premium accounts with gold badges appear first

### Upload Flow Screen
- Progress steps: blue dots for current, gray for future, white checkmarks for complete
- Large upload zones: dashed dark gray cards
- Preview thumbnails: dark gray with blue border when selected
- "Generate Summary" button: bright blue, fixed bottom, full-width

### Pitch Summary Screen
- Account header: logo + name white on pure black
- Gold "Premium Recommendation" banner if applicable
- Tabbed interface: blue underline for active, gray for inactive
- Product cards: dark gray elevated with blue accent elements
- Share button: blue, top-right
- "Save to History" footer button

### Library Screen
- Category pills: blue active, dark gray inactive, horizontal scroll
- Grid view toggle: icons in top-right, blue
- Document cards with blue icons
- Offline indicator: gold download icon for cached items

## Images

**Minimal Strategic Use**:
- Product bottle images: 120x120px squares in recommendation cards (light background behind bottle)
- Account logos: 56x56px circles with dark gray background fallback
- Document thumbnails: 80x120px previews
- NO hero images - utility app focused on efficiency
- Empty states: simple blue-tinted illustrations on dark background

## Special Considerations

**Status Indicators**:
- Offline mode: gold airplane icon in top bar
- Sync status: blue spinning icon
- Premium accounts: gold crown or star icon
- Cached documents: gold download checkmark

**Loading States**: 
- Skeleton screens: dark gray shimmer on black
- Progress: blue indeterminate spinners
- AI analysis: pulsing blue dots

**Empty States**:
- Simple blue icon illustration
- White heading, gray description
- Blue CTA button
- Dark background maintained

**Accessibility**:
- Minimum contrast ratio 7:1 for white on black
- Blue accent meets AA standards
- Touch targets: 44x44px minimum
- Focus indicators: blue outline