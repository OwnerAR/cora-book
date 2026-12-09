CREATE TYPE consignment_status AS ENUM ('open', 'settled');

CREATE TABLE consignment_payables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches (id),
    supplier_name TEXT NOT NULL,
    item_note TEXT NOT NULL DEFAULT '',
    sale_amount NUMERIC(18, 2) NOT NULL CHECK (sale_amount > 0),
    commission NUMERIC(18, 2) NOT NULL CHECK (commission >= 0),
    modal_amount NUMERIC(18, 2) NOT NULL CHECK (modal_amount >= 0),
    status consignment_status NOT NULL DEFAULT 'open',
    sale_transaction_id UUID REFERENCES transactions (id),
    settlement_transaction_id UUID REFERENCES transactions (id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    settled_at TIMESTAMPTZ,
    CHECK (sale_amount = commission + modal_amount)
);

CREATE INDEX idx_consignment_payables_branch_status ON consignment_payables (branch_id, status);