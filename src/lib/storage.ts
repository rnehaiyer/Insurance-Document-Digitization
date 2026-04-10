import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type { InsuranceDocument, ExtractedData, FilterOptions } from '@/types'

export type { InsuranceDocument, ExtractedData }

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://ekhifpcpclgehsuknhip.supabase.co'
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_BhuGmIy81wgUR94o3MuvTg_V-53CIX-'

let supabase: SupabaseClient | null = null

export function getSupabase(): SupabaseClient | null {
  if (!supabase) {
    try {
      supabase = createClient(supabaseUrl, supabaseKey, {
        auth: { autoRefreshToken: true, persistSession: true }
      })
    } catch {
      console.warn('Failed to initialize Supabase')
    }
  }
  return supabase
}

const STORAGE_KEY = 'insurance_documents'
const EXTRACTED_KEY = 'extracted_data'

function getLocalDocuments(): InsuranceDocument[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch {
    return []
  }
}

function setLocalDocuments(docs: InsuranceDocument[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(docs))
}

function getLocalExtracted(): Record<string, ExtractedData> {
  try {
    return JSON.parse(localStorage.getItem(EXTRACTED_KEY) || '{}')
  } catch {
    return {}
  }
}

function setLocalExtracted(data: Record<string, ExtractedData>): void {
  localStorage.setItem(EXTRACTED_KEY, JSON.stringify(data))
}

export async function saveDocument(doc: Omit<InsuranceDocument, 'id' | 'created_at'>): Promise<InsuranceDocument> {
  const client = getSupabase()
  
  const mockDoc: InsuranceDocument = {
    ...doc,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  }

  if (!client) {
    const existing = getLocalDocuments()
    existing.unshift(mockDoc)
    setLocalDocuments(existing)
    return mockDoc
  }

  try {
    const { data, error } = await client
      .from('insurance_documents')
      .insert(doc)
      .select()
      .single()

    if (error) throw error
    return data
  } catch {
    const existing = getLocalDocuments()
    existing.unshift(mockDoc)
    setLocalDocuments(existing)
    return mockDoc
  }
}

export async function updateDocument(id: string, updates: Partial<InsuranceDocument>): Promise<InsuranceDocument | null> {
  const client = getSupabase()

  if (!client) {
    const existing = getLocalDocuments()
    const index = existing.findIndex(d => d.id === id)
    if (index !== -1) {
      existing[index] = { ...existing[index], ...updates }
      setLocalDocuments(existing)
      return existing[index]
    }
    return null
  }

  try {
    const { data, error } = await client
      .from('insurance_documents')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  } catch {
    const existing = getLocalDocuments()
    const index = existing.findIndex(d => d.id === id)
    if (index !== -1) {
      existing[index] = { ...existing[index], ...updates }
      setLocalDocuments(existing)
      return existing[index]
    }
    return null
  }
}

export async function getDocuments(userId?: string): Promise<InsuranceDocument[]> {
  const client = getSupabase()

  if (!client) {
    let docs = getLocalDocuments()
    if (userId) docs = docs.filter(d => d.user_id === userId)
    return docs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }

  try {
    let query = client.from('insurance_documents').select('*').order('created_at', { ascending: false })
    if (userId) query = query.eq('user_id', userId)
    const { data, error } = await query
    if (error) throw error
    return data || []
  } catch {
    let docs = getLocalDocuments()
    if (userId) docs = docs.filter(d => d.user_id === userId)
    return docs
  }
}

export async function getDocumentById(id: string): Promise<InsuranceDocument | null> {
  const client = getSupabase()

  if (!client) {
    const docs = getLocalDocuments()
    return docs.find(d => d.id === id) || null
  }

  try {
    const { data, error } = await client
      .from('insurance_documents')
      .select('*')
      .eq('id', id)
      .single()
    if (error) throw error
    return data
  } catch {
    const docs = getLocalDocuments()
    return docs.find(d => d.id === id) || null
  }
}

export async function deleteDocument(id: string): Promise<boolean> {
  const client = getSupabase()

  if (!client) {
    const existing = getLocalDocuments()
    const filtered = existing.filter(d => d.id !== id)
    setLocalDocuments(filtered)
    
    const extracted = getLocalExtracted()
    delete extracted[id]
    setLocalExtracted(extracted)
    return true
  }

  try {
    const { error } = await client.from('insurance_documents').delete().eq('id', id)
    if (error) throw error
    return true
  } catch {
    const existing = getLocalDocuments()
    const filtered = existing.filter(d => d.id !== id)
    setLocalDocuments(filtered)
    return true
  }
}

export async function saveExtractedData(data: ExtractedData): Promise<ExtractedData> {
  const client = getSupabase()

  if (!client) {
    const extracted = getLocalExtracted()
    extracted[data.document_id] = data
    setLocalExtracted(extracted)
    return data
  }

  try {
    let existing = null
    try {
      const result = await client
        .from('extracted_data')
        .select('id')
        .eq('document_id', data.document_id)
        .single()
      existing = result.data
    } catch {
      existing = null
    }

    if (existing) {
      const { data: updated, error } = await client
        .from('extracted_data')
        .update(data)
        .eq('document_id', data.document_id)
        .select()
        .single()
      if (error) throw error
      return updated
    } else {
      const { data: inserted, error } = await client
        .from('extracted_data')
        .insert(data)
        .select()
        .single()
      if (error) throw error
      return inserted
    }
  } catch {
    const extracted = getLocalExtracted()
    extracted[data.document_id] = data
    setLocalExtracted(extracted)
    return data
  }
}

export async function getExtractedData(documentId: string): Promise<ExtractedData | null> {
  const client = getSupabase()

  if (!client) {
    const extracted = getLocalExtracted()
    return extracted[documentId] || null
  }

  try {
    const { data, error } = await client
      .from('extracted_data')
      .select('*')
      .eq('document_id', documentId)
      .single()
    if (error) throw error
    return data
  } catch {
    const extracted = getLocalExtracted()
    return extracted[documentId] || null
  }
}

export async function getAllExtractedData(userId?: string): Promise<ExtractedData[]> {
  const client = getSupabase()

  if (!client) {
    const docs = getLocalDocuments()
    const filtered = userId ? docs.filter(d => d.user_id === userId) : docs
    const extracted = getLocalExtracted()
    return filtered.map(d => extracted[d.id]).filter(Boolean)
  }

  try {
    let query = client.from('extracted_data').select('*')
    const { data, error } = await query
    if (error) throw error
    return data || []
  } catch {
    const docs = getLocalDocuments()
    const filtered = userId ? docs.filter(d => d.user_id === userId) : docs
    const extracted = getLocalExtracted()
    return filtered.map(d => extracted[d.id]).filter(Boolean)
  }
}

export async function filterDocuments(filters: FilterOptions, userId?: string): Promise<InsuranceDocument[]> {
  const docs = await getDocuments(userId)
  
  return docs.filter(doc => {
    if (filters.status && doc.status !== filters.status) return false
    return true
  })
}

export async function searchByExtracted(
  query: string,
  field?: keyof ExtractedData
): Promise<ExtractedData[]> {
  const allData = await getAllExtractedData()
  
  if (!field) {
    return allData.filter(item => 
      Object.values(item).some(val => 
        String(val).toLowerCase().includes(query.toLowerCase())
      )
    )
  }
  
  return allData.filter(item => 
    String(item[field]).toLowerCase().includes(query.toLowerCase())
  )
}

export async function exportToExcel(): Promise<void> {
  const { utils, writeFile } = await import('xlsx')
  const extracted = await getAllExtractedData()
  const docs = await getDocuments()
  
  const data = docs.map(doc => {
    const ext = extracted.find(e => e.document_id === doc.id)
    return {
      // File Info
      'File Name': doc.file_name,
      'Status': doc.status,
      
      // Policy Identification
      'Policy No.': ext?.insurance_number || '',
      'Invoice No.': ext?.invoice_number || '',
      'Invoice Date': ext?.invoice_date || '',
      'Policy Issue Date': ext?.policy_issue_date || '',
      'UIN No.': ext?.uin_number || '',
      'Receipt No.': ext?.receipt_number || '',
      
      // Insured / Owner Details
      'Name': ext?.owner_name || '',
      'Address': ext?.owner_address || '',
      'Mobile': ext?.owner_mobile || '',
      'Email': ext?.owner_email || '',
      'Aadhar No.': ext?.aadhar_number || '',
      'Partner Name': ext?.partner_name || '',
      'Partner Code': ext?.partner_code || '',
      'Partner Mobile No.': ext?.partner_mobile || '',
      'Partner Email': ext?.partner_email || '',
      
      // Vehicle Details
      'RTO Location': ext?.rto_location || '',
      'Make': ext?.vehicle_make || '',
      'Model / Vehicle Variant': ext?.vehicle_model || ext?.vehicle_variant || '',
      'Body Type': ext?.body_type || '',
      'Fuel Type': ext?.fuel_type || '',
      'Engine No.': ext?.engine_number || '',
      'Chassis No.': ext?.chassis_number || '',
      'Year of Registration': ext?.year_of_registration || '',
      'Year of Manufacture': ext?.year_of_manufacture || '',
      'Seating Capacity': ext?.seating_capacity || '',
      'Power': ext?.power || '',
      'Odometer': ext?.odometer || '',
      'FASTag Number': ext?.fastag_number || '',
      'Financier Details': ext?.financier_details || '',
      
      // Policy Coverage & Period
      'Period of Policy': ext?.period_of_policy || '',
      'Own Damage Cover': ext?.own_damage_cover || '',
      'Third Party Liability Cover': ext?.third_party_liability_cover || '',
      'PA Owner Driver': ext?.pa_owner_driver || '',
      'NCB %': ext?.ncb_percentage || '',
      'Compulsory Deductible': ext?.compulsory_deductible || '',
      'Voluntary Deductible': ext?.voluntary_deductible || '',
      'Additional Excess': ext?.additional_excess || '',
      'Coverages Opted': ext?.coverages_opted || '',
      
      // Vehicle IDV
      'Vehicle IDV': ext?.vehicle_idv || '',
      'Non-Electrical Accessories IDV': ext?.non_electrical_accessories_idv || '',
      'Electrical Accessories IDV': ext?.electrical_accessories_idv || '',
      'CNG/LPG IDV': ext?.cng_lpg_idv || '',
      'Total IDV': ext?.total_idv || '',
      'PA Owner Driver IDV': ext?.pa_owner_driver_idv || '',
      
      // Premium Details
      'Own Damage Premium': ext?.own_damage_premium || '',
      'NCB': ext?.ncb || '',
      'Total OD Premium': ext?.total_od_premium || '',
      'Basic Third-Party Liability': ext?.basic_third_party_liability || '',
      'PA Cover for Owner-Driver': ext?.pa_cover_owner_driver || '',
      'Legal Liability to Employees': ext?.legal_liability_employees || '',
      'Legal Liability to Paid Driver': ext?.legal_liability_paid_driver || '',
      'PA Cover for Unnamed Passengers': ext?.pa_cover_unnamed_passengers || '',
      'PA Cover for Paid Driver': ext?.pa_cover_paid_driver || '',
      'Total Act Premium': ext?.total_act_premium || '',
      'Net Premium': ext?.net_premium || '',
      'IGST': ext?.igst || '',
      'Final Premium': ext?.final_premium || '',
      
      // Nominee Details
      'Nominee Name': ext?.nominee_name || '',
      'Nominee Mobile': ext?.nominee_mobile || '',
      'Nominee Email': ext?.nominee_email || '',
      'Present Address': ext?.nominee_present_address || '',
      'Permanent Address': ext?.nominee_permanent_address || '',
      'Relationship with Insured': ext?.nominee_relationship || '',
      'Authorized Person Details': ext?.authorized_person_details || '',
      'Percentage of Claim Amount': ext?.claim_amount_percentage || '',
      'Bank Account Details': ext?.bank_account_details || '',
      
      // Endorsement
      'Endorsement Invoice Number': ext?.endorsement_invoice_number || '',
      'Endorsement Invoice Date': ext?.endorsement_invoice_date || '',
      'Endorsement Net Premium': ext?.endorsement_net_premium || '',
      'Endorsement GST': ext?.endorsement_gst || '',
      'Endorsement Gross Premium': ext?.endorsement_gross_premium || '',
      
      // Other Details
      'Previous Insurer': ext?.previous_insurer || '',
      'Previous Policy No.': ext?.previous_policy_number || '',
      'Previous Policy Expiry Date': ext?.previous_policy_expiry_date || '',
      'IMT Endorsements': ext?.imt_endorsements || '',
      'GSTIN/UIN No.': ext?.gstin_number || '',
      'Other Receipt No.': ext?.other_receipt_number || '',
      'Receipt Date': ext?.other_receipt_date || '',
      'State Code': ext?.state_code || '',
      
      // Metadata
      'Confidence': ext?.confidence_score ? `${Math.round(ext.confidence_score * 100)}%` : '',
      'Processed Date': doc.processed_at ? new Date(doc.processed_at).toLocaleDateString() : '',
    }
  })
  
  const ws = utils.json_to_sheet(data)
  const wb = utils.book_new()
  utils.book_append_sheet(wb, ws, 'Insurance Documents')
  writeFile(wb, `insurance_export_${new Date().toISOString().split('T')[0]}.xlsx`)
}
