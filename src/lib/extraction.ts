import type { ExtractedData } from '@/types'

const FIELD_PATTERNS: Record<string, RegExp[]> = {
  // Policy Identification
  insurance_number: [
    /policy\s*(?:no|number|no\.|#)?\s*:?\s*([A-Z0-9\-\/]+)/i,
    /policy\s*number\s*:?\s*([A-Z0-9\-\/]+)/i,
    /pol\s*no\s*:?\s*([A-Z0-9\-\/]+)/i,
  ],
  invoice_number: [
    /invoice\s*(?:no|number|#)?\s*:?\s*([A-Z0-9\-\/]+)/i,
    /inv\s*(?:no|#)?\s*:?\s*([A-Z0-9\-\/]+)/i,
  ],
  invoice_date: [
    /invoice\s*date\s*:?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
  ],
  policy_issue_date: [
    /policy\s*issue\s*date\s*:?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
    /issue\s*date\s*:?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
  ],
  uin_number: [
    /UIN\s*(?:no|#)?\s*:?\s*([A-Z0-9]+)/i,
    /UIN\s*:?\s*([A-Z0-9]+)/i,
  ],
  receipt_number: [
    /receipt\s*(?:no|number|#)?\s*:?\s*([A-Z0-9\-\/]+)/i,
  ],

  // Insured / Owner Details
  owner_name: [
    /(?:insured\s*name|name\s*of\s*insured|proposer|name)\s*:?\s*([A-Z][A-Za-z\s]+)/i,
    /(?:insured|owner|proposer)\s*:?\s*([A-Z][A-Za-z\s]+)/i,
  ],
  owner_address: [
    /(?:address|insured\s*address)\s*:?\s*([A-Za-z0-9\s,\-\.]+)/i,
  ],
  owner_mobile: [
    /mobile\s*(?:no|number|#)?\s*:?\s*(\+?[\d\s\-]{10,})/i,
    /(?:phone|mobile)\s*:?\s*(\+?[\d\s\-]{10,})/i,
  ],
  owner_email: [
    /email\s*:?\s*([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})/i,
  ],
  aadhar_number: [
    /aadhar\s*(?:no|#)?\s*:?\s*([\d\s]{12,})/i,
    /aadhaar\s*:?\s*([\d\s]{12,})/i,
  ],
  partner_name: [
    /partner\s*name\s*:?\s*([A-Za-z\s]+)/i,
  ],
  partner_code: [
    /partner\s*code\s*:?\s*([A-Z0-9\-]+)/i,
  ],
  partner_mobile: [
    /partner\s*mobile\s*:?\s*(\+?[\d\s\-]{10,})/i,
  ],
  partner_email: [
    /partner\s*email\s*:?\s*([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})/i,
  ],

  // Vehicle Details
  rto_location: [
    /RTO\s*(?:location)?\s*:?\s*([A-Za-z\s]+)/i,
    /registration\s*(?:location)?\s*:?\s*([A-Za-z\s]+)/i,
  ],
  vehicle_make: [
    /(?:make|manufacturer|brand)\s*:?\s*([A-Za-z]+)/i,
  ],
  vehicle_model: [
    /(?:model|vehicle\s*model)\s*:?\s*([A-Za-z0-9\s\-]+)/i,
    /variant\s*:?\s*([A-Za-z0-9\s\-]+)/i,
  ],
  vehicle_variant: [
    /(?:variant|sub\s*type)\s*:?\s*([A-Za-z0-9\s\-]+)/i,
  ],
  body_type: [
    /body\s*type\s*:?\s*([A-Za-z\s]+)/i,
  ],
  fuel_type: [
    /fuel\s*type\s*:?\s*([A-Za-z\s]+)/i,
  ],
  engine_number: [
    /engine\s*(?:no|number|#)?\s*:?\s*([A-Z0-9]+)/i,
    /engine\s*:?\s*([A-Z0-9]{5,})/i,
  ],
  chassis_number: [
    /chassis\s*(?:no|number|#)?\s*:?\s*([A-Z0-9]+)/i,
    /VIN\s*:?\s*([A-Z0-9]{17})/i,
  ],
  year_of_registration: [
    /(?:year\s*of\s*registration|registration\s*year)\s*:?\s*(\d{4})/i,
    /registered\s*:?\s*(\d{4})/i,
  ],
  year_of_manufacture: [
    /(?:year\s*of\s*manufacture|MFG|manufacture\s*year)\s*:?\s*(\d{4})/i,
  ],
  seating_capacity: [
    /seating\s*capacity\s*:?\s*(\d+)/i,
    /seats\s*:?\s*(\d+)/i,
  ],
  power: [
    /power\s*:?\s*([\d.]+\s*HP)/i,
    /power\s*:?\s*([\d.]+\s*KW)/i,
  ],
  odometer: [
    /odometer\s*:?\s*([\d,]+)/i,
    /km\s*:?\s*([\d,]+)/i,
  ],
  fastag_number: [
    /FASTag\s*(?:no|#)?\s*:?\s*([A-Z0-9]+)/i,
    /FASTag\s*:?\s*([A-Z0-9]+)/i,
  ],
  financier_details: [
    /financier\s*details?\s*:?\s*([A-Za-z0-9\s]+)/i,
    /financed\s*by\s*:?\s*([A-Za-z0-9\s]+)/i,
  ],

  // Policy Coverage & Period
  period_of_policy: [
    /period\s*of\s*policy\s*:?\s*([\d\s\w]+)/i,
    /policy\s*period\s*:?\s*([\d\s\w]+)/i,
    /tenure\s*:?\s*([\d\s\w]+)/i,
  ],
  own_damage_cover: [
    /own\s*damage\s*cover\s*:?\s*([A-Za-z\s]+)/i,
    /OD\s*cover\s*:?\s*([A-Za-z\s]+)/i,
  ],
  third_party_liability_cover: [
    /third\s*party\s*liability\s*:?\s*([A-Za-z\s]+)/i,
    /TP\s*cover\s*:?\s*([A-Za-z\s]+)/i,
  ],
  pa_owner_driver: [
    /PA\s*owner\s*driver\s*:?\s*([A-Za-z\s]+)/i,
    /PA\s*to\s*owner\s*:?\s*([A-Za-z\s]+)/i,
  ],
  ncb_percentage: [
    /NCB\s*%?\s*:?\s*([\d]+%)/i,
    /No\s*Claim\s*Bonus\s*:?\s*([\d]+%)/i,
  ],
  compulsory_deductible: [
    /compulsory\s*deductible\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  voluntary_deductible: [
    /voluntary\s*deductible\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  additional_excess: [
    /additional\s*excess\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  coverages_opted: [
    /coverages?\s*opted\s*:?\s*([A-Za-z0-9,\s]+)/i,
    /covers?\s*opted\s*:?\s*([A-Za-z0-9,\s]+)/i,
  ],

  // Vehicle IDV
  vehicle_idv: [
    /vehicle\s*IDV\s*:?\s*Rs\.?\s*([\d,]+)/i,
    /IDV\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  non_electrical_accessories_idv: [
    /non[\-\s]*electrical\s*accessories\s*IDV\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  electrical_accessories_idv: [
    /electrical\s*accessories\s*IDV\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  cng_lpg_idv: [
    /CNG\/LPG\s*IDV\s*:?\s*Rs\.?\s*([\d,]+)/i,
    /CNG\s*IDV\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  total_idv: [
    /total\s*IDV\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  pa_owner_driver_idv: [
    /PA\s*owner\s*driver\s*IDV\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],

  // Premium Details
  own_damage_premium: [
    /own\s*damage\s*premium\s*:?\s*Rs\.?\s*([\d,]+)/i,
    /OD\s*premium\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  ncb: [
    /NCB\s*:?\s*Rs\.?\s*([\d,]+)/i,
    /No\s*Claim\s*Bonus\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  total_od_premium: [
    /total\s*OD\s*premium\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  basic_third_party_liability: [
    /basic\s*third\s*party\s*liability\s*:?\s*Rs\.?\s*([\d,]+)/i,
    /basic\s*TP\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  pa_cover_owner_driver: [
    /PA\s*cover\s*owner[\-\s]*driver\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  legal_liability_employees: [
    /legal\s*liability\s*employees\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  legal_liability_paid_driver: [
    /legal\s*liability\s*paid\s*driver\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  pa_cover_unnamed_passengers: [
    /PA\s*cover\s*unnamed\s*passengers\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  pa_cover_paid_driver: [
    /PA\s*cover\s*paid\s*driver\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  total_act_premium: [
    /total\s*ACT\s*premium\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  net_premium: [
    /net\s*premium\s*:?\s*Rs\.?\s*([\d,]+)/i,
    /total\s*premium\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  igst: [
    /IGST\s*:?\s*Rs\.?\s*([\d,]+)/i,
    /GST\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  final_premium: [
    /final\s*premium\s*:?\s*Rs\.?\s*([\d,]+)/i,
    /grand\s*total\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],

  // Nominee Details
  nominee_name: [
    /nominee\s*name\s*:?\s*([A-Z][A-Za-z\s]+)/i,
    /name\s*of\s*nominee\s*:?\s*([A-Z][A-Za-z\s]+)/i,
  ],
  nominee_mobile: [
    /nominee\s*mobile\s*:?\s*(\+?[\d\s\-]{10,})/i,
  ],
  nominee_email: [
    /nominee\s*email\s*:?\s*([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})/i,
  ],
  nominee_present_address: [
    /nominee\s*present\s*address\s*:?\s*([A-Za-z0-9\s,\-\.]+)/i,
  ],
  nominee_permanent_address: [
    /nominee\s*permanent\s*address\s*:?\s*([A-Za-z0-9\s,\-\.]+)/i,
  ],
  nominee_relationship: [
    /relationship\s*:?\s*([A-Za-z\s]+)/i,
  ],
  authorized_person_details: [
    /authorized\s*person\s*details\s*:?\s*([A-Za-z0-9\s]+)/i,
  ],
  claim_amount_percentage: [
    /claim\s*amount\s*percentage\s*:?\s*([\d]+%)/i,
  ],
  bank_account_details: [
    /bank\s*account\s*details\s*:?\s*([A-Za-z0-9\s]+)/i,
    /bank\s*details\s*:?\s*([A-Za-z0-9\s]+)/i,
  ],

  // Endorsement
  endorsement_invoice_number: [
    /endorsement\s*invoice\s*number\s*:?\s*([A-Z0-9\-\/]+)/i,
  ],
  endorsement_invoice_date: [
    /endorsement\s*invoice\s*date\s*:?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
  ],
  endorsement_net_premium: [
    /endorsement\s*net\s*premium\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  endorsement_gst: [
    /endorsement\s*(?:GST|IGST|CGST|SGST)\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  endorsement_gross_premium: [
    /endorsement\s*gross\s*premium\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],

  // Other Details
  previous_insurer: [
    /previous\s*insurer\s*:?\s*([A-Za-z\s]+)/i,
  ],
  previous_policy_number: [
    /previous\s*policy\s*number\s*:?\s*([A-Z0-9\-\/]+)/i,
  ],
  previous_policy_expiry_date: [
    /previous\s*policy\s*expiry\s*date\s*:?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
  ],
  imt_endorsements: [
    /IMT\s*endorsements\s*:?\s*([A-Za-z0-9,\s]+)/i,
  ],
  gstin_number: [
    /GSTIN\s*:?\s*([A-Z0-9]{15})/i,
    /GSTIN\/UIN\s*:?\s*([A-Z0-9]{15})/i,
  ],
  other_receipt_number: [
    /receipt\s*no\s*:?\s*([A-Z0-9\-\/]+)/i,
  ],
  other_receipt_date: [
    /receipt\s*date\s*:?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
  ],
  state_code: [
    /state\s*code\s*:?\s*([A-Z0-9]+)/i,
  ],

  // Legacy fields for backwards compatibility
  policy_start_date: [
    /policy\s*(?:start|commencement|from)\s*date\s*:?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
  ],
  policy_expiry_date: [
    /policy\s*(?:expiry|expiration|valid\s*until|end|valid\s*to)\s*date\s*:?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
  ],
  insurer_name: [
    /(?:insurer|company|provider|from)\s*:?\s*([A-Z][A-Za-z\s&]+(?:Ltd|Insurance|Limited|Corporation|Inc)?)/i,
  ],
  premium_amount: [
    /premium\s*(?:amount|payable|total)?\s*:?\s*Rs\.?\s*([\d,]+(?:\.\d{2})?)/i,
  ],
  coverage_type: [
    /(?:coverage|cover|type\s*of\s*cover)\s*:?\s*([A-Za-z\s]+)/i,
  ],
  policy_type: [
    /(?:policy\s*type|plan|package)\s*:?\s*([A-Za-z\s]+)/i,
  ],
  vehicle_registration_number: [
    /(?:registration|reg\.|vehicle\s*(?:no|number|#)?|rto)\s*:?\s*([A-Z]{2}\s*[0-9]{1,2}\s*[A-Z]{1,3}\s*[0-9]{2,4})/i,
  ],
  idv_value: [
    /(?:idv|insured\s*declared\s*value)\s*:?\s*Rs\.?\s*([\d,]+)/i,
  ],
  add_ons: [
    /(?:add-ons|addons|optional\s*covers|extra\s*cover)\s*:?\s*([A-Za-z0-9,\s]+)/i,
  ],
  claim_status: [
    /(?:claim\s*status|previous\s*claims|claims?\s*history)\s*:?\s*([A-Za-z]+)/i,
  ],
}

function extractField(text: string, fieldPatterns: RegExp[]): string | null {
  for (const pattern of fieldPatterns) {
    const match = text.match(pattern)
    if (match && match[1]) {
      return match[1].trim()
    }
  }
  return null
}

export function extractInsuranceData(ocrText: string, documentId: string): ExtractedData {
  const now = new Date().toISOString()
  
  const extracted: ExtractedData = {
    id: crypto.randomUUID(),
    document_id: documentId,
    
    // Policy Identification
    insurance_number: extractField(ocrText, FIELD_PATTERNS.insurance_number),
    invoice_number: extractField(ocrText, FIELD_PATTERNS.invoice_number),
    invoice_date: extractField(ocrText, FIELD_PATTERNS.invoice_date),
    policy_issue_date: extractField(ocrText, FIELD_PATTERNS.policy_issue_date),
    uin_number: extractField(ocrText, FIELD_PATTERNS.uin_number),
    receipt_number: extractField(ocrText, FIELD_PATTERNS.receipt_number),
    
    // Insured / Owner Details
    owner_name: extractField(ocrText, FIELD_PATTERNS.owner_name),
    owner_address: extractField(ocrText, FIELD_PATTERNS.owner_address),
    owner_mobile: extractField(ocrText, FIELD_PATTERNS.owner_mobile),
    owner_email: extractField(ocrText, FIELD_PATTERNS.owner_email),
    aadhar_number: extractField(ocrText, FIELD_PATTERNS.aadhar_number),
    partner_name: extractField(ocrText, FIELD_PATTERNS.partner_name),
    partner_code: extractField(ocrText, FIELD_PATTERNS.partner_code),
    partner_mobile: extractField(ocrText, FIELD_PATTERNS.partner_mobile),
    partner_email: extractField(ocrText, FIELD_PATTERNS.partner_email),
    
    // Vehicle Details
    rto_location: extractField(ocrText, FIELD_PATTERNS.rto_location),
    vehicle_make: extractField(ocrText, FIELD_PATTERNS.vehicle_make),
    vehicle_model: extractField(ocrText, FIELD_PATTERNS.vehicle_model),
    vehicle_variant: extractField(ocrText, FIELD_PATTERNS.vehicle_variant),
    body_type: extractField(ocrText, FIELD_PATTERNS.body_type),
    fuel_type: extractField(ocrText, FIELD_PATTERNS.fuel_type),
    engine_number: extractField(ocrText, FIELD_PATTERNS.engine_number),
    chassis_number: extractField(ocrText, FIELD_PATTERNS.chassis_number),
    year_of_registration: extractField(ocrText, FIELD_PATTERNS.year_of_registration),
    year_of_manufacture: extractField(ocrText, FIELD_PATTERNS.year_of_manufacture),
    seating_capacity: extractField(ocrText, FIELD_PATTERNS.seating_capacity),
    power: extractField(ocrText, FIELD_PATTERNS.power),
    odometer: extractField(ocrText, FIELD_PATTERNS.odometer),
    fastag_number: extractField(ocrText, FIELD_PATTERNS.fastag_number),
    financier_details: extractField(ocrText, FIELD_PATTERNS.financier_details),
    
    // Policy Coverage & Period
    period_of_policy: extractField(ocrText, FIELD_PATTERNS.period_of_policy),
    own_damage_cover: extractField(ocrText, FIELD_PATTERNS.own_damage_cover),
    third_party_liability_cover: extractField(ocrText, FIELD_PATTERNS.third_party_liability_cover),
    pa_owner_driver: extractField(ocrText, FIELD_PATTERNS.pa_owner_driver),
    ncb_percentage: extractField(ocrText, FIELD_PATTERNS.ncb_percentage),
    compulsory_deductible: extractField(ocrText, FIELD_PATTERNS.compulsory_deductible),
    voluntary_deductible: extractField(ocrText, FIELD_PATTERNS.voluntary_deductible),
    additional_excess: extractField(ocrText, FIELD_PATTERNS.additional_excess),
    coverages_opted: extractField(ocrText, FIELD_PATTERNS.coverages_opted),
    
    // Vehicle IDV
    vehicle_idv: extractField(ocrText, FIELD_PATTERNS.vehicle_idv),
    non_electrical_accessories_idv: extractField(ocrText, FIELD_PATTERNS.non_electrical_accessories_idv),
    electrical_accessories_idv: extractField(ocrText, FIELD_PATTERNS.electrical_accessories_idv),
    cng_lpg_idv: extractField(ocrText, FIELD_PATTERNS.cng_lpg_idv),
    total_idv: extractField(ocrText, FIELD_PATTERNS.total_idv),
    pa_owner_driver_idv: extractField(ocrText, FIELD_PATTERNS.pa_owner_driver_idv),
    
    // Premium Details
    own_damage_premium: extractField(ocrText, FIELD_PATTERNS.own_damage_premium),
    ncb: extractField(ocrText, FIELD_PATTERNS.ncb),
    total_od_premium: extractField(ocrText, FIELD_PATTERNS.total_od_premium),
    basic_third_party_liability: extractField(ocrText, FIELD_PATTERNS.basic_third_party_liability),
    pa_cover_owner_driver: extractField(ocrText, FIELD_PATTERNS.pa_cover_owner_driver),
    legal_liability_employees: extractField(ocrText, FIELD_PATTERNS.legal_liability_employees),
    legal_liability_paid_driver: extractField(ocrText, FIELD_PATTERNS.legal_liability_paid_driver),
    pa_cover_unnamed_passengers: extractField(ocrText, FIELD_PATTERNS.pa_cover_unnamed_passengers),
    pa_cover_paid_driver: extractField(ocrText, FIELD_PATTERNS.pa_cover_paid_driver),
    total_act_premium: extractField(ocrText, FIELD_PATTERNS.total_act_premium),
    net_premium: extractField(ocrText, FIELD_PATTERNS.net_premium),
    igst: extractField(ocrText, FIELD_PATTERNS.igst),
    final_premium: extractField(ocrText, FIELD_PATTERNS.final_premium),
    
    // Nominee Details
    nominee_name: extractField(ocrText, FIELD_PATTERNS.nominee_name),
    nominee_mobile: extractField(ocrText, FIELD_PATTERNS.nominee_mobile),
    nominee_email: extractField(ocrText, FIELD_PATTERNS.nominee_email),
    nominee_present_address: extractField(ocrText, FIELD_PATTERNS.nominee_present_address),
    nominee_permanent_address: extractField(ocrText, FIELD_PATTERNS.nominee_permanent_address),
    nominee_relationship: extractField(ocrText, FIELD_PATTERNS.nominee_relationship),
    authorized_person_details: extractField(ocrText, FIELD_PATTERNS.authorized_person_details),
    claim_amount_percentage: extractField(ocrText, FIELD_PATTERNS.claim_amount_percentage),
    bank_account_details: extractField(ocrText, FIELD_PATTERNS.bank_account_details),
    
    // Endorsement
    endorsement_invoice_number: extractField(ocrText, FIELD_PATTERNS.endorsement_invoice_number),
    endorsement_invoice_date: extractField(ocrText, FIELD_PATTERNS.endorsement_invoice_date),
    endorsement_net_premium: extractField(ocrText, FIELD_PATTERNS.endorsement_net_premium),
    endorsement_gst: extractField(ocrText, FIELD_PATTERNS.endorsement_gst),
    endorsement_gross_premium: extractField(ocrText, FIELD_PATTERNS.endorsement_gross_premium),
    
    // Other Details
    previous_insurer: extractField(ocrText, FIELD_PATTERNS.previous_insurer),
    previous_policy_number: extractField(ocrText, FIELD_PATTERNS.previous_policy_number),
    previous_policy_expiry_date: extractField(ocrText, FIELD_PATTERNS.previous_policy_expiry_date),
    imt_endorsements: extractField(ocrText, FIELD_PATTERNS.imt_endorsements),
    gstin_number: extractField(ocrText, FIELD_PATTERNS.gstin_number),
    other_receipt_number: extractField(ocrText, FIELD_PATTERNS.other_receipt_number),
    other_receipt_date: extractField(ocrText, FIELD_PATTERNS.other_receipt_date),
    state_code: extractField(ocrText, FIELD_PATTERNS.state_code),
    
    // Legacy / backwards compatible
    policy_start_date: extractField(ocrText, FIELD_PATTERNS.policy_start_date),
    policy_expiry_date: extractField(ocrText, FIELD_PATTERNS.policy_expiry_date),
    insurer_name: extractField(ocrText, FIELD_PATTERNS.insurer_name),
    premium_amount: extractField(ocrText, FIELD_PATTERNS.premium_amount),
    coverage_type: extractField(ocrText, FIELD_PATTERNS.coverage_type),
    policy_type: extractField(ocrText, FIELD_PATTERNS.policy_type),
    vehicle_registration_number: extractField(ocrText, FIELD_PATTERNS.vehicle_registration_number),
    idv_value: extractField(ocrText, FIELD_PATTERNS.idv_value),
    add_ons: extractField(ocrText, FIELD_PATTERNS.add_ons),
    claim_status: extractField(ocrText, FIELD_PATTERNS.claim_status),
    
    confidence_score: calculateConfidence(ocrText),
    created_at: now,
  }

  return extracted
}

function calculateConfidence(text: string): number {
  let score = 0
  const totalFields = Object.keys(FIELD_PATTERNS).length
  
  for (const field of Object.keys(FIELD_PATTERNS)) {
    const value = extractField(text, FIELD_PATTERNS[field as keyof typeof FIELD_PATTERNS])
    if (value) score++
  }
  
  return Math.round((score / totalFields) * 100) / 100
}

export function validateExtractedData(data: ExtractedData): string[] {
  const errors: string[] = []
  
  if (data.policy_start_date && !isValidDate(data.policy_start_date)) {
    errors.push('Invalid policy start date format')
  }
  
  if (data.policy_expiry_date && !isValidDate(data.policy_expiry_date)) {
    errors.push('Invalid policy expiry date format')
  }
  
  if (data.premium_amount && !/^[\d,]+(?:\.\d{2})?$/.test(data.premium_amount)) {
    errors.push('Invalid premium amount format')
  }
  
  if (data.vehicle_registration_number && !/^[A-Z]{2}\s*\d{1,2}\s*[A-Z]{1,3}\s*\d{2,4}$/.test(data.vehicle_registration_number)) {
    errors.push('Invalid vehicle registration number format')
  }
  
  return errors
}

function isValidDate(dateStr: string): boolean {
  const datePattern = /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/
  if (!datePattern.test(dateStr)) return false
  
  const parts = dateStr.split(/[\/\-]/)
  const day = parseInt(parts[0])
  const month = parseInt(parts[1])
  
  if (month < 1 || month > 12) return false
  if (day < 1 || day > 31) return false
  
  return true
}

export function normalizeDate(dateStr: string): string {
  if (!dateStr) return ''
  
  const parts = dateStr.split(/[\/\-]/)
  if (parts.length !== 3) return dateStr
  
  let day = parseInt(parts[0])
  let month = parseInt(parts[1])
  let year = parseInt(parts[2])
  
  if (year < 100) year += 2000
  
  return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`
}

export const FIELD_GROUPS = [
  { name: 'Policy Identification', fields: ['insurance_number', 'invoice_number', 'invoice_date', 'policy_issue_date', 'uin_number', 'receipt_number'] },
  { name: 'Insured / Owner Details', fields: ['owner_name', 'owner_address', 'owner_mobile', 'owner_email', 'aadhar_number', 'partner_name', 'partner_code', 'partner_mobile', 'partner_email'] },
  { name: 'Vehicle Details', fields: ['rto_location', 'vehicle_make', 'vehicle_model', 'vehicle_variant', 'body_type', 'fuel_type', 'engine_number', 'chassis_number', 'year_of_registration', 'year_of_manufacture', 'seating_capacity', 'power', 'odometer', 'fastag_number', 'financier_details'] },
  { name: 'Policy Coverage & Period', fields: ['period_of_policy', 'own_damage_cover', 'third_party_liability_cover', 'pa_owner_driver', 'ncb_percentage', 'compulsory_deductible', 'voluntary_deductible', 'additional_excess', 'coverages_opted'] },
  { name: 'Vehicle IDV', fields: ['vehicle_idv', 'non_electrical_accessories_idv', 'electrical_accessories_idv', 'cng_lpg_idv', 'total_idv', 'pa_owner_driver_idv'] },
  { name: 'Premium Details', fields: ['own_damage_premium', 'ncb', 'total_od_premium', 'basic_third_party_liability', 'pa_cover_owner_driver', 'legal_liability_employees', 'legal_liability_paid_driver', 'pa_cover_unnamed_passengers', 'pa_cover_paid_driver', 'total_act_premium', 'net_premium', 'igst', 'final_premium'] },
  { name: 'Nominee Details', fields: ['nominee_name', 'nominee_mobile', 'nominee_email', 'nominee_present_address', 'nominee_permanent_address', 'nominee_relationship', 'authorized_person_details', 'claim_amount_percentage', 'bank_account_details'] },
  { name: 'Endorsement', fields: ['endorsement_invoice_number', 'endorsement_invoice_date', 'endorsement_net_premium', 'endorsement_gst', 'endorsement_gross_premium'] },
  { name: 'Other Details', fields: ['previous_insurer', 'previous_policy_number', 'previous_policy_expiry_date', 'imt_endorsements', 'gstin_number', 'other_receipt_number', 'other_receipt_date', 'state_code'] },
]

export const FIELD_LABELS: Record<string, string> = {
  insurance_number: 'Policy No.',
  invoice_number: 'Invoice No.',
  invoice_date: 'Invoice Date',
  policy_issue_date: 'Policy Issue Date',
  uin_number: 'UIN No.',
  receipt_number: 'Receipt No.',
  owner_name: 'Name',
  owner_address: 'Address',
  owner_mobile: 'Mobile',
  owner_email: 'Email',
  aadhar_number: 'Aadhar No.',
  partner_name: 'Partner Name',
  partner_code: 'Partner Code',
  partner_mobile: 'Partner Mobile No.',
  partner_email: 'Partner Email',
  rto_location: 'RTO Location',
  vehicle_make: 'Make',
  vehicle_model: 'Model',
  vehicle_variant: 'Vehicle Variant',
  body_type: 'Body Type',
  fuel_type: 'Fuel Type',
  engine_number: 'Engine No.',
  chassis_number: 'Chassis No.',
  year_of_registration: 'Year of Registration',
  year_of_manufacture: 'Year of Manufacture',
  seating_capacity: 'Seating Capacity',
  power: 'Power',
  odometer: 'Odometer',
  fastag_number: 'FASTag Number',
  financier_details: 'Financier Details',
  period_of_policy: 'Period of Policy',
  own_damage_cover: 'Own Damage Cover',
  third_party_liability_cover: 'Third Party Liability Cover',
  pa_owner_driver: 'PA Owner Driver',
  ncb_percentage: 'NCB %',
  compulsory_deductible: 'Compulsory Deductible',
  voluntary_deductible: 'Voluntary Deductible',
  additional_excess: 'Additional Excess',
  coverages_opted: 'Coverages Opted',
  vehicle_idv: 'Vehicle IDV',
  non_electrical_accessories_idv: 'Non-Electrical Accessories IDV',
  electrical_accessories_idv: 'Electrical Accessories IDV',
  cng_lpg_idv: 'CNG/LPG IDV',
  total_idv: 'Total IDV',
  pa_owner_driver_idv: 'PA Owner Driver',
  own_damage_premium: 'Own Damage Premium',
  ncb: 'NCB',
  total_od_premium: 'Total OD Premium',
  basic_third_party_liability: 'Basic Third-Party Liability',
  pa_cover_owner_driver: 'PA Cover for Owner-Driver',
  legal_liability_employees: 'Legal Liability to Employees',
  legal_liability_paid_driver: 'Legal Liability to Paid Driver',
  pa_cover_unnamed_passengers: 'PA Cover for Unnamed Passengers',
  pa_cover_paid_driver: 'PA Cover for Paid Driver',
  total_act_premium: 'Total Act Premium',
  net_premium: 'Net Premium',
  igst: 'IGST',
  final_premium: 'Final Premium',
  nominee_name: 'Name of Nominee',
  nominee_mobile: 'Mobile Number',
  nominee_email: 'Email ID',
  nominee_present_address: 'Present Address',
  nominee_permanent_address: 'Permanent Address',
  nominee_relationship: 'Relationship with Insured',
  authorized_person_details: 'Details of Authorized Person',
  claim_amount_percentage: 'Percentage of Claim Amount',
  bank_account_details: 'Bank Account Details',
  endorsement_invoice_number: 'Invoice Number',
  endorsement_invoice_date: 'Invoice Date',
  endorsement_net_premium: 'Net Premium',
  endorsement_gst: 'GST (IGST/CGST/SGST/UTGST/Cess)',
  endorsement_gross_premium: 'Gross Premium',
  previous_insurer: 'Previous Insurer',
  previous_policy_number: 'Previous Policy No.',
  previous_policy_expiry_date: 'Previous Policy Expiry Date',
  imt_endorsements: 'IMT Endorsements',
  gstin_number: 'GSTIN/UIN No.',
  other_receipt_number: 'Receipt No.',
  other_receipt_date: 'Receipt Date',
  state_code: 'State Code',
}
