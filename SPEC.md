# OCR Document Processor - Project Specification

## 1. Project Overview

**Project Name:** DocuScan AI  
**Type:** Web Application (OCR Document Processing)  
**Core Functionality:** Upload images/documents, process them using DeepSeek OCR, extract text, and manage processed documents with Supabase backend.  
**Target Users:** Students, professionals, and anyone needing to extract text from images/documents.

## 2. Technology Stack

- **Frontend:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS + shadcn/ui
- **Animations:** Framer Motion
- **Backend:** Supabase (Auth, Storage, Database)
- **OCR:** DeepSeek OCR API
- **State Management:** Zustand
- **Notifications:** React Hot Toast

## 3. UI/UX Specification

### Color Palette
- **Primary:** `#0F172A` (Slate 900 - Dark navy)
- **Secondary:** `#3B82F6` (Blue 500 - Vibrant blue)
- **Accent:** `#10B981` (Emerald 500 - Success green)
- **Background:** `#F8FAFC` (Slate 50 - Light gray)
- **Surface:** `#FFFFFF` (White)
- **Text Primary:** `#1E293B` (Slate 800)
- **Text Secondary:** `#64748B` (Slate 500)
- **Border:** `#E2E8F0` (Slate 200)
- **Error:** `#EF4444` (Red 500)

### Typography
- **Font Family:** "Inter", system-ui, sans-serif
- **Headings:** 
  - H1: 36px, font-weight 700
  - H2: 28px, font-weight 600
  - H3: 22px, font-weight 600
- **Body:** 16px, font-weight 400
- **Small:** 14px, font-weight 400

### Layout Structure
- **Header:** Fixed top navigation with logo, nav links, user menu
- **Main Content:** Centered container, max-width 1200px
- **Hero Section:** Large upload area with animated visual cues
- **Document Grid:** 3-column responsive grid for processed documents
- **Footer:** Minimal footer with links

### Responsive Breakpoints
- Mobile: < 640px (1 column)
- Tablet: 640px - 1024px (2 columns)
- Desktop: > 1024px (3 columns)

### Components

#### 1. Upload Zone
- Large drag-and-drop area with dashed border
- Animated pulse effect on hover
- File type indicators (PNG, JPG, PDF warning)
- Progress indicator during upload
- States: default, hover, uploading, success, error

#### 2. Document Card
- Thumbnail preview
- Document name, date, status badge
- Action buttons (view, download, delete)
- Hover: scale up 1.02, shadow increase

#### 3. OCR Result Panel
- Split view: original image | extracted text
- Copy to clipboard button
- Download as text/PDF
- Highlight text sections

#### 4. Stats Dashboard
- Animated counters for documents processed
- Visual charts (pie chart for document types)
- Recent activity timeline

### Animations
- **Page Transitions:** Fade in with slide up (300ms)
- **Card Hover:** Scale 1.02, shadow elevation
- **Upload Progress:** Pulsing ring animation
- **Stats Counters:** Count up animation on load
- **Notifications:** Slide in from top-right

## 4. Functionality Specification

### Core Features

#### Authentication (Supabase Auth)
- Email/password sign up and login
- Session management
- Protected routes

#### Document Upload
- Drag and drop or click to upload
- Accept: PNG, JPG, JPEG, BMP, WEBP
- Max file size: 10MB
- Store in Supabase Storage bucket

#### OCR Processing
- Send image to DeepSeek OCR API
- Display processing status
- Show extracted text with confidence scores
- Support for multiple languages

#### Document Management
- List all user documents
- View OCR results
- Download extracted text
- Delete documents

#### Dashboard
- Total documents count
- Documents processed today
- Storage usage
- Recent activity

### Data Models (Supabase)

#### documents
- id: uuid (primary key)
- user_id: uuid (foreign key)
- file_name: text
- file_url: text
- ocr_text: text (nullable)
- status: enum (pending, processing, completed, failed)
- confidence: float (nullable)
- created_at: timestamp

## 5. Supabase Configuration

```
Project ID: ekhifpcpclgehsuknhip
Public Key: sb_publishable_BhuGmIy81wgUR94o3MuvTg_V-53CIX-
Private Key: <your-private-key>
```

Add these to your .env file:
```
VITE_SUPABASE_URL=https://ekhifpcpclgehsuknhip.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_BhuGmIy81wgUR94o3MuvTg_V-53CIX-
```

### Storage Buckets
- `documents` - Store uploaded images

### Database Tables
- `documents` - Document records

## 6. Acceptance Criteria

1. User can sign up and login
2. User can upload images via drag-and-drop
3. Uploaded images are processed with DeepSeek OCR
4. Extracted text is displayed with copy functionality
5. Documents are saved and listed in dashboard
6. User can delete documents
7. UI is responsive and works on mobile
8. Animations are smooth and enhance UX
9. Error states are handled gracefully
10. Application builds without errors
