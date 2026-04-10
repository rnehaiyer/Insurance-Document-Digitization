# Insurance Document Manager

A comprehensive web application for uploading, processing, and extracting data from insurance documents using OCR technology.

## Features

- **Multi-Format Upload**: Support for PDF, images (PNG, JPG, WEBP), and ZIP files
- **Bulk Processing**: Upload multiple documents at once
- **Automated Extraction**: Extract 15+ key fields from insurance documents
- **Search & Filter**: Search by vehicle number, insurer, owner name
- **Excel Export**: Download all extracted data to Excel
- **PDF Preview**: View original documents inline
- **Real-time Processing**: Track processing status

## Extracted Fields (15+)

| # | Field | Description |
|---|-------|-------------|
| 1 | Insurance Number | Policy number |
| 2 | Policy Start Date | Coverage start date |
| 3 | Policy Expiry Date | Coverage end date |
| 4 | Insurer Name | Insurance company |
| 5 | Premium Amount | Premium paid |
| 6 | Coverage Type | Comprehensive/Third Party |
| 7 | Policy Type | Vehicle category |
| 8 | Vehicle Number | Registration number |
| 9 | Vehicle Make | Manufacturer |
| 10 | Vehicle Model | Model name |
| 11 | Engine Number | Engine serial |
| 12 | Chassis Number | VIN |
| 13 | Owner Name | Vehicle owner |
| 14 | IDV | Insured Declared Value |
| 15 | Add-ons | Extra covers |
| 16 | Claim Status | Claims history |

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Styling**: Tailwind CSS + shadcn/ui
- **OCR**: Tesseract.js (free, browser-based)
- **PDF Processing**: PDF.js
- **ZIP Processing**: JSZip
- **State**: Zustand
- **Animations**: Framer Motion
- **Excel Export**: SheetJS (xlsx)
- **Backend**: Supabase (optional - works offline with localStorage)

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Running

Open http://localhost:5173 in your browser.

## Supabase Setup (Optional - for production)

1. Create a Supabase project at https://supabase.com
2. Run the SQL from `database/schema.sql` in Supabase SQL Editor
3. Update credentials in `src/lib/storage.ts`

## Database Schema

Tables:
- `users` - User accounts
- `insurance_documents` - Uploaded documents
- `extracted_data` - Extracted fields
- `api_keys` - API access keys
- `activity_logs` - Activity tracking

See `database/schema.sql` for complete schema.

## API Documentation

Full Swagger documentation available in `docs/api-docs.yaml`

### Base URL
```
https://ekhifpcpclgehsuknhip.supabase.co/functions/v1
```

### Authentication
```bash
Authorization: Bearer <your-api-key>
```

### Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /documents | List documents |
| POST | /documents | Upload document |
| GET | /documents/:id | Get document |
| DELETE | /documents/:id | Delete document |
| GET | /extraction/:id | Get extracted data |
| GET | /search | Search documents |
| GET | /export/excel | Export to Excel |
| GET | /summary | Dashboard stats |

## Project Structure

```
docusscan/
├── src/
│   ├── components/       # UI components
│   ├── lib/
│   │   ├── ocr.ts        # OCR processing
│   │   ├── extraction.ts  # Field extraction
│   │   └── storage.ts    # Data storage
│   ├── pages/            # Page components
│   ├── types/            # TypeScript types
│   └── store/            # Zustand store
├── database/
│   └── schema.sql        # Database schema
├── docs/
│   ├── api-docs.yaml     # API docs (Swagger)
│   └── sample-export.json # Sample Excel data
└── SPEC.md               # Specification
```

## Sample Excel Output

See `docs/sample-export.json` for example exported data format.

## License

MIT
