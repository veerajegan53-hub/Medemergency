-- MedMango PostgreSQL schema
-- Run: psql -d medmango -f database/schema.sql
-- Database starts completely empty. No seed/demo data in this file.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================
-- PATIENTS
-- =========================================================
CREATE TABLE IF NOT EXISTS patients (
    patient_id      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    display_id      VARCHAR(20) UNIQUE NOT NULL,        -- human-friendly e.g. MM-000123
    full_name       VARCHAR(150) NOT NULL,
    date_of_birth   DATE,
    gender          VARCHAR(20),
    phone_number    VARCHAR(20) UNIQUE NOT NULL,
    address         TEXT,
    emergency_contact_name  VARCHAR(150),
    emergency_contact_phone VARCHAR(20),
    email           VARCHAR(150) UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    preferred_language VARCHAR(10) NOT NULL DEFAULT 'en', -- 'en' | 'ta'
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================
-- DOCTORS
-- =========================================================
CREATE TABLE IF NOT EXISTS doctors (
    doctor_id       UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    display_id      VARCHAR(20) UNIQUE NOT NULL,        -- e.g. DR-000045
    full_name       VARCHAR(150) NOT NULL,
    doctor_number   VARCHAR(50) UNIQUE NOT NULL,        -- registration/license number
    phone_number    VARCHAR(20) UNIQUE NOT NULL,
    email           VARCHAR(150) UNIQUE NOT NULL,
    specialization  VARCHAR(150),
    hospital_or_clinic VARCHAR(200),
    password_hash   VARCHAR(255) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================
-- MEDICAL HISTORY (patient-entered, doctor can add separate entries)
-- =========================================================
CREATE TABLE IF NOT EXISTS medical_history (
    history_id      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id      UUID NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    category        VARCHAR(50) NOT NULL,   -- 'disease' | 'allergy' | 'medication' | 'treatment' | 'other'
    description     TEXT NOT NULL,
    created_by_role VARCHAR(10) NOT NULL CHECK (created_by_role IN ('patient','doctor')),
    created_by_id   UUID NOT NULL,          -- patient_id or doctor_id depending on role
    is_editable_by_patient BOOLEAN NOT NULL DEFAULT TRUE, -- false for doctor-added entries
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_medical_history_patient ON medical_history(patient_id);

-- =========================================================
-- MEDICAL DOCUMENTS (uploaded reports/files)
-- =========================================================
CREATE TABLE IF NOT EXISTS medical_documents (
    document_id     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id      UUID NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    document_type   VARCHAR(50) NOT NULL,  -- 'lab_report' | 'ecg' | 'scan' | 'medical_report' | 'prescription' | 'other'
    original_filename VARCHAR(255) NOT NULL,
    stored_filename   VARCHAR(255) NOT NULL,
    storage_path      VARCHAR(500) NOT NULL,
    mime_type         VARCHAR(100),
    file_size_bytes   BIGINT,
    uploaded_by_role  VARCHAR(10) NOT NULL CHECK (uploaded_by_role IN ('patient','doctor')),
    uploaded_by_id    UUID NOT NULL,
    extracted_text    TEXT,                -- populated by AI service document processing
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_medical_documents_patient ON medical_documents(patient_id);

-- =========================================================
-- DOCTOR CONSULTATIONS (doctor-added, never overwrites patient data)
-- =========================================================
CREATE TABLE IF NOT EXISTS doctor_consultations (
    consultation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id      UUID NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    doctor_id       UUID NOT NULL REFERENCES doctors(doctor_id) ON DELETE CASCADE,
    notes           TEXT NOT NULL,
    diagnosis       TEXT,
    treatment_plan  TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_consultations_patient ON doctor_consultations(patient_id);
CREATE INDEX IF NOT EXISTS idx_consultations_doctor ON doctor_consultations(doctor_id);

-- =========================================================
-- QR MAPPING (secure identifier only, never medical data)
-- =========================================================
CREATE TABLE IF NOT EXISTS qr_mapping (
    qr_id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id      UUID NOT NULL UNIQUE REFERENCES patients(patient_id) ON DELETE CASCADE,
    qr_token        VARCHAR(100) UNIQUE NOT NULL, -- random opaque token encoded in the QR image
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_qr_token ON qr_mapping(qr_token);

-- =========================================================
-- ACCESS RECORDS (audit trail of doctor access to patient data)
-- =========================================================
CREATE TABLE IF NOT EXISTS access_records (
    access_id       UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id      UUID NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    doctor_id       UUID NOT NULL REFERENCES doctors(doctor_id) ON DELETE CASCADE,
    access_type     VARCHAR(30) NOT NULL,  -- 'qr_scan' | 'view_record' | 'add_consultation' | 'upload_document'
    access_status   VARCHAR(20) NOT NULL DEFAULT 'granted', -- 'granted' | 'denied'
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_access_patient ON access_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_access_doctor ON access_records(doctor_id);

-- =========================================================
-- AI SUMMARIES
-- =========================================================
CREATE TABLE IF NOT EXISTS ai_summaries (
    summary_id      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id      UUID NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    summary_text    TEXT NOT NULL,
    language        VARCHAR(10) NOT NULL DEFAULT 'en',
    source_document_ids UUID[] DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_summaries_patient ON ai_summaries(patient_id);

-- =========================================================
-- Trigger: auto-update updated_at columns
-- =========================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_patients_updated_at ON patients;
CREATE TRIGGER trg_patients_updated_at BEFORE UPDATE ON patients
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_doctors_updated_at ON doctors;
CREATE TRIGGER trg_doctors_updated_at BEFORE UPDATE ON doctors
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_history_updated_at ON medical_history;
CREATE TRIGGER trg_history_updated_at BEFORE UPDATE ON medical_history
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_consultations_updated_at ON doctor_consultations;
CREATE TRIGGER trg_consultations_updated_at BEFORE UPDATE ON doctor_consultations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();