# Design Guidelines: Liquor Sales Companion App

## Design Approach

**Selected Approach**: Design System + Productivity References
- **Primary System**: Material Design principles for mobile-first productivity
- **References**: Linear (clean efficiency), Notion (document handling), Asana (workflow clarity)
- **Rationale**: Field sales tool requires reliability, speed, and clear information hierarchy over visual novelty

## Core Design Principles

1. **Mobile-First Field Productivity**: Optimized for one-handed use, thumb-friendly tap targets
2. **Scannable Information**: Sales people need to quickly digest pitch recommendations
3. **Clear Action Hierarchy**: Primary actions (upload, generate summary) prominently accessible
4. **Professional Restraint**: Clean, trustworthy interface appropriate for B2B sales context

## Typography System

**Font Family**: Inter or Work Sans via Google Fonts CDN
- **Headlines (Account Names, Section Titles)**: 700 weight, 1.5rem - 2rem
- **Subheadings (Product Names, Categories)**: 600 weight, 1.125rem - 1.25rem  
- **Body Text (Pitch Content, Descriptions)**: 400 weight, 1rem, 1.6 line-height for readability
- **Labels & Metadata**: 500 weight, 0.875rem, uppercase tracking for form labels
- **Action Text (Buttons, CTAs)**: 600 weight, 1rem

## Layout System

**Spacing Primitives**: Tailwind units of 2, 4, 6, 8, 12, 16
- Container padding: `p-4` mobile, `p-6` tablet, `p-8` desktop
- Section spacing: `space-y-6` for vertical rhythm
- Card/component gaps: `gap-4` for grids, `space-y-3` for stacked content
- Generous tap targets: minimum `h-12` for mobile buttons

**Responsive Strategy**:
- Mobile: Single column, full-width cards, fixed bottom action bar
- Tablet/Desktop: Two-column layout for document viewing + summary display

## Component Library

### Navigation
**Mobile Bottom Tab Bar** (Fixed position):
- 4 tabs: Accounts, Upload, Documents, Profile
- Icons from Heroicons (outline style)
- Active state with filled icon variant
- Safe area padding for notched devices

**Top App Bar**:
- Account name/context display
- Back navigation (when in detail views)
- Action overflow menu (⋮) for secondary functions

### Upload Workflow Components

**Document Upload Cards**:
- Dashed border container (`border-2 border-dashed`)
- Large upload icon (64px) centered
- "Tap to upload" or drag-drop text
- File type indicators (PDF, JPG accepted)
- Upload progress indicators with percentage

**Menu Preview Tiles**:
- Thumbnail image (left, 80x80px)
- File name truncated with ellipsis
- File size and type metadata
- Remove/replace icon button (right-aligned)

### Summary Display Components

**Pitch Recommendation Cards**:
- Product header with spirit name and type
- Key talking points as bulleted list (`list-disc pl-5`)
- Pairing suggestions in separate subsection
- "Copy pitch" icon button for quick clipboard access
- Expandable/collapsible sections for detailed specs

**Insight Badges**:
- Pill-shaped tags for quick wins ("Menu gap opportunity", "Seasonal match")
- Small, inline within recommendation cards
- Icon + text combination

### Account Management

**Account List Items**:
- Two-line layout: Account name (bold) + last visit date
- Trailing chevron for navigation
- Dividers between items (`divide-y`)
- Quick actions on swipe (mobile pattern)

**Visit History Timeline**:
- Vertical timeline with date markers
- Summary preview cards attached to timeline nodes
- "View full summary" expansion

### Document Viewer

**Reference Document Grid**:
- Card-based layout: 2 columns mobile, 3-4 desktop
- Document thumbnail or icon
- Title and category label
- Last updated timestamp
- Quick view/download actions

**PDF/Document Viewer Modal**:
- Full-screen overlay
- Pinch-to-zoom support
- Page navigation controls (mobile-friendly)
- Share and download actions in header

### Forms & Inputs

**Text Inputs**:
- Floating label pattern (Material Design style)
- Clear affordance with underline or subtle border
- Helper text below for context
- Error states with inline validation messages

**Action Buttons**:
- Primary CTA: Full-width on mobile (`w-full`), auto-width desktop
- Height: `h-12` minimum for touch targets
- Rounded corners: `rounded-lg`
- Icon + text combinations where appropriate
- Loading states with spinner

## Animations

**Use Sparingly**:
- Subtle fade-in for content loading (200ms)
- Slide transitions for modal/sheet entry (300ms ease-out)
- Progress indicators during AI analysis (indeterminate spinner)
- Success state micro-animations (checkmark bounce, 400ms)
- NO scroll-triggered or decorative animations

## Page Structures

### Landing/Home Screen
- Account search bar at top
- Recent accounts list (last 5 visits)
- Quick action cards: "New Visit", "View Documents", "Upload Materials"
- Summary statistics: visits this week, active accounts

### Upload Flow Screen
- Step indicator (1/3, 2/3, 3/3)
- Large upload areas for Food Menu, Cocktail Menu, Other Docs
- Preview thumbnails after upload
- "Generate Summary" primary button (fixed bottom on mobile)

### Pitch Summary Screen
- Account header with logo/name
- Generated timestamp
- Tabbed sections: Overview, Product Matches, Talking Points, Full Analysis
- Share/export actions (PDF download, email)
- Save to account history button

### Documents Library Screen
- Search/filter bar
- Category tabs: Spirits Catalog, Sales Materials, Training, Spec Sheets
- Grid of document cards with quick preview
- Offline availability indicators

## Image Strategy

**Minimal Visual Imagery**:
- Product bottle thumbnails (square, 120x120px) in recommendations
- Account logos (if available, 48x48px circles)
- Document preview thumbnails
- NO hero images - this is a utility app focused on efficiency
- Icons carry visual weight instead of photography

## Special Considerations

**Offline Functionality**: Clear visual indicators when content is cached vs. requires connection
**Loading States**: Skeleton screens for content loading, not blank white screens
**Empty States**: Helpful illustrations with clear CTAs ("Upload your first menu to get started")
**Error Handling**: Friendly but professional error messages with recovery actions