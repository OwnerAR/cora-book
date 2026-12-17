CREATE TABLE stock_opname_stated (
    branch_id UUID NOT NULL REFERENCES branches (id) ON DELETE CASCADE,
    variant_id UUID NOT NULL REFERENCES product_variants (id) ON DELETE CASCADE,
    as_of_date DATE NOT NULL,
    stated_qty INT NOT NULL CHECK (stated_qty >= 0),
    note TEXT NOT NULL DEFAULT '',
    updated_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (branch_id, variant_id, as_of_date)
);

CREATE INDEX idx_stock_opname_stated_as_of ON stock_opname_stated (as_of_date);