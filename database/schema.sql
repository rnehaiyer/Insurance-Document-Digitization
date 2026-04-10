-- =============================================
-- Insurance Document Manager - Database Schema
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- USERS TABLE
-- =============================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- INSURANCE DOCUMENTS TABLE
-- =============================================
CREATE TABLE insurance_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    file_name VARCHAR(500) NOT NULL,
    file_url TEXT NOT NULL,
    file_type VARCHAR(50) NOT NULL CHECK (file_type IN ('pdf', 'image', 'zip')),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    ocr_text TEXT,
    raw_text TEXT,
    file_size INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT
);

-- Create indexes for insurance_documents
CREATE INDEX idx_documents_user_id ON insurance_documents(user_id);
CREATE INDEX idx_documents_status ON insurance_documents(status);
CREATE INDEX idx_documents_created_at ON insurance_documents(created_at DESC);

-- =============================================
-- EXTRACTED DATA TABLE
-- =============================================
CREATE TABLE extracted_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES insurance_documents(id) ON DELETE CASCADE UNIQUE,
    
    -- Policy Information
    insurance_number VARCHAR(100),
    policy_start_date DATE,
    policy_expiry_date DATE,
    policy_type VARCHAR(100),
    coverage_type VARCHAR(100),
    
    -- Financial
    premium_amount VARCHAR(50),
    idv_value VARCHAR(50),
    
    -- Insurer
    insurer_name VARCHAR(255),
    
    -- Vehicle Information
    vehicle_registration_number VARCHAR(50),
    vehicle_make VARCHAR(100),
    vehicle_model VARCHAR(100),
    engine_number VARCHAR(100),
    chassis_number VARCHAR(100),
    
    -- Owner
    owner_name VARCHAR(255),
    
    -- Additional
    add_ons TEXT,
    claim_status VARCHAR(50),
    
    -- Metadata
    confidence_score DECIMAL(5,2),
    raw_extracted_json JSONB,
    validated BOOLEAN DEFAULT FALSE,
    validation_errors JSONB,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for extracted_data
CREATE INDEX idx_extracted_document_id ON extracted_data(document_id);
CREATE INDEX idx_extracted_vehicle_number ON extracted_data(vehicle_registration_number);
CREATE INDEX idx_extracted_insurer ON extracted_data(insurer_name);
CREATE INDEX idx_extracted_expiry ON extracted_data(policy_expiry_date);
CREATE INDEX idx_extracted_owner ON extracted_data(owner_name);

-- =============================================
-- API KEYS TABLE (For External API Access)
-- =============================================
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    key_name VARCHAR(100) NOT NULL,
    api_key VARCHAR(255) UNIQUE NOT NULL,
    api_secret VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    expires_at TIMESTAMP WITH TIME ZONE,
    last_used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_api_keys_user ON api_keys(user_id);
CREATE INDEX idx_api_keys_key ON api_keys(api_key) WHERE is_active = TRUE;

-- =============================================
-- ACTIVITY LOG TABLE
-- =============================================
CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id UUID,
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_user ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_created ON activity_logs(created_at DESC);

-- =============================================
-- VIEWS
-- =============================================

-- View for dashboard summary
CREATE OR REPLACE VIEW document_summary AS
SELECT 
    u.id as user_id,
    u.email,
    COUNT(d.id) as total_documents,
    COUNT(CASE WHEN d.status = 'completed' THEN 1 END) as processed,
    COUNT(CASE WHEN d.status = 'failed' THEN 1 END) as failed,
    COUNT(CASE WHEN d.status = 'processing' THEN 1 END) as processing,
    COUNT(CASE WHEN d.policy_expiry_date < NOW() THEN 1 END) as expired_policies
FROM users u
LEFT JOIN insurance_documents d ON u.id = d.user_id
LEFT JOIN extracted_data e ON d.id = e.document_id
GROUP BY u.id, u.email;

-- View for expiring policies
CREATE OR REPLACE VIEW expiring_policies AS
SELECT 
    d.id as document_id,
    d.file_name,
    e.vehicle_registration_number,
    e.owner_name,
    e.insurer_name,
    e.policy_expiry_date,
    e.premium_amount,
    DATEDIFF('day', NOW(), e.policy_expiry_date) as days_until_expiry
FROM insurance_documents d
JOIN extracted_data e ON d.id = e.document_id
WHERE d.status = 'completed' 
    AND e.policy_expiry_date IS NOT NULL
    AND e.policy_expiry_date > NOW()
    AND DATEDIFF('day', NOW(), e.policy_expiry_date) <= 30
ORDER BY e.policy_expiry_date ASC;

-- =============================================
-- FUNCTIONS
-- =============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for extracted_data
CREATE TRIGGER update_extracted_data_timestamp
    BEFORE UPDATE ON extracted_data
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================

ALTER TABLE insurance_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE extracted_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own documents
CREATE POLICY "Users can view own documents" 
    ON insurance_documents FOR SELECT 
    USING (user_id = auth.uid() OR auth.role() = 'service_role');

CREATE POLICY "Users can insert own documents" 
    ON insurance_documents FOR INSERT 
    WITH CHECK (user_id = auth.uid() OR auth.role() = 'service_role');

CREATE POLICY "Users can update own documents" 
    ON insurance_documents FOR UPDATE 
    USING (user_id = auth.uid() OR auth.role() = 'service_role');

CREATE POLICY "Users can delete own documents" 
    ON insurance_documents FOR DELETE 
    USING (user_id = auth.uid() OR auth.role() = 'service_role');

-- =============================================
-- SEEDS (Sample Data)
-- =============================================

-- Insert sample user (for testing)
INSERT INTO users (id, email, name) VALUES 
    ('00000000-0000-0000-0000-000000000001', 'demo@example.com', 'Demo User')
ON CONFLICT (email) DO NOTHING;
