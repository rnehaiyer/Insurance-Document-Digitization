export interface InsuranceDocument {
  id: string
  user_id: string
  file_name: string
  file_url: string
  file_type: 'pdf' | 'image' | 'zip'
  status: 'pending' | 'processing' | 'completed' | 'failed'
  ocr_text: string | null
  raw_text: string | null
  created_at: string
  processed_at: string | null
  error_message: string | null
  
  // File metadata
  file_size?: number
  file_hash?: string
  
  // Duplicate detection
  is_duplicate?: boolean
  duplicate_of?: string
  duplicate_similarity?: number
  
  // Scan quality
  quality_score?: number
  quality_issues?: string[]
  
  // Retry mechanism
  retry_count?: number
  max_retries?: number
  last_retry_at?: string | null
  next_retry_at?: string | null
  
  // Processing metadata
  processing_time_ms?: number
  ocr_confidence?: number
}

export interface ExtractedData {
  id: string
  document_id: string
  
  // Policy Identification
  insurance_number: string | null
  invoice_number: string | null
  invoice_date: string | null
  policy_issue_date: string | null
  uin_number: string | null
  receipt_number: string | null
  
  // Insured / Owner Details
  owner_name: string | null
  owner_address: string | null
  owner_mobile: string | null
  owner_email: string | null
  aadhar_number: string | null
  partner_name: string | null
  partner_code: string | null
  partner_mobile: string | null
  partner_email: string | null
  
  // Vehicle Details
  rto_location: string | null
  vehicle_make: string | null
  vehicle_model: string | null
  vehicle_variant: string | null
  body_type: string | null
  fuel_type: string | null
  engine_number: string | null
  chassis_number: string | null
  year_of_registration: string | null
  year_of_manufacture: string | null
  seating_capacity: string | null
  power: string | null
  odometer: string | null
  fastag_number: string | null
  financier_details: string | null
  
  // Policy Coverage & Period
  period_of_policy: string | null
  own_damage_cover: string | null
  third_party_liability_cover: string | null
  pa_owner_driver: string | null
  ncb_percentage: string | null
  compulsory_deductible: string | null
  voluntary_deductible: string | null
  additional_excess: string | null
  coverages_opted: string | null
  
  // Vehicle IDV
  vehicle_idv: string | null
  non_electrical_accessories_idv: string | null
  electrical_accessories_idv: string | null
  cng_lpg_idv: string | null
  total_idv: string | null
  pa_owner_driver_idv: string | null
  
  // Premium Details
  own_damage_premium: string | null
  ncb: string | null
  total_od_premium: string | null
  basic_third_party_liability: string | null
  pa_cover_owner_driver: string | null
  legal_liability_employees: string | null
  legal_liability_paid_driver: string | null
  pa_cover_unnamed_passengers: string | null
  pa_cover_paid_driver: string | null
  total_act_premium: string | null
  net_premium: string | null
  igst: string | null
  final_premium: string | null
  
  // Nominee Details
  nominee_name: string | null
  nominee_mobile: string | null
  nominee_email: string | null
  nominee_present_address: string | null
  nominee_permanent_address: string | null
  nominee_relationship: string | null
  authorized_person_details: string | null
  claim_amount_percentage: string | null
  bank_account_details: string | null
  
  // Endorsement
  endorsement_invoice_number: string | null
  endorsement_invoice_date: string | null
  endorsement_net_premium: string | null
  endorsement_gst: string | null
  endorsement_gross_premium: string | null
  
  // Other Details
  previous_insurer: string | null
  previous_policy_number: string | null
  previous_policy_expiry_date: string | null
  imt_endorsements: string | null
  gstin_number: string | null
  other_receipt_number: string | null
  other_receipt_date: string | null
  state_code: string | null
  
  // Legacy / backwards compatible fields
  policy_start_date: string | null
  policy_expiry_date: string | null
  insurer_name: string | null
  premium_amount: string | null
  coverage_type: string | null
  policy_type: string | null
  vehicle_registration_number: string | null
  idv_value: string | null
  add_ons: string | null
  claim_status: string | null
  
  // Metadata
  confidence_score: number | null
  created_at: string
}

export interface DocumentWithExtracted extends InsuranceDocument {
  extracted?: ExtractedData | null
}

export interface FilterOptions {
  vehicleNumber: string
  expiryDate: string
  insurer: string
  status: string
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}
