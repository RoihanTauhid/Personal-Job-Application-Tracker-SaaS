CREATE TABLE IF NOT EXISTS applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    cv_id UUID NULL REFERENCES cvs(id) ON DELETE RESTRICT,
    cv_name_snapshot VARCHAR(255) NULL,
    company_name VARCHAR(255) NOT NULL,
    job_position VARCHAR(255) NOT NULL,
    location VARCHAR(255) NULL,
    applied_at DATE NULL,
    salary VARCHAR(100) NULL,
    job_description TEXT NULL,
    qualifications TEXT NULL,
    job_url TEXT NULL,
    work_location VARCHAR(20) NULL CHECK (work_location IS NULL OR work_location IN ('WFO', 'WFH', 'Hybrid', 'Remote')),
    employment_type VARCHAR(20) NULL CHECK (employment_type IS NULL OR employment_type IN ('Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance')),
    status VARCHAR(20) NOT NULL CHECK (status IN ('Wishlist', 'Applied', 'Screening', 'Assessment', 'Interview', 'Offering', 'Accepted', 'Rejected', 'Withdrawn')),
    personal_notes TEXT NULL,
    deleted_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_applications_applied_at_required CHECK (status = 'Wishlist' OR applied_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_user_status ON applications(user_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_user_deleted_at ON applications(user_id, deleted_at);
CREATE INDEX IF NOT EXISTS idx_applications_user_company_name ON applications(user_id, company_name);
CREATE INDEX IF NOT EXISTS idx_applications_user_job_position ON applications(user_id, job_position);
