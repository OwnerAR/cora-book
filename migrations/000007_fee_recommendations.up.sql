CREATE TABLE fee_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_type TEXT NOT NULL,
    amount_min NUMERIC(18, 2) NOT NULL CHECK (amount_min >= 0),
    amount_max NUMERIC(18, 2) NOT NULL CHECK (amount_max >= amount_min),
    recommended_fee NUMERIC(18, 2) NOT NULL CHECK (recommended_fee >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_fee_rec_product ON fee_recommendations (product_type, amount_min, amount_max);