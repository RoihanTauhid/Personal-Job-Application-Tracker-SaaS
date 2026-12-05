CREATE TABLE IF NOT EXISTS application_status_histories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    previous_status VARCHAR(20) NULL CHECK (previous_status IS NULL OR previous_status IN ('Wishlist', 'Applied', 'Screening', 'Assessment', 'Interview', 'Offering', 'Accepted', 'Rejected', 'Withdrawn')),
    new_status VARCHAR(20) NOT NULL CHECK (new_status IN ('Wishlist', 'Applied', 'Screening', 'Assessment', 'Interview', 'Offering', 'Accepted', 'Rejected', 'Withdrawn')),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_status_histories_app_changed_at ON application_status_histories(application_id, changed_at);
