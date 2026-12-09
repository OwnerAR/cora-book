CREATE TYPE branch_loan_status AS ENUM ('open', 'settled');

CREATE TABLE branch_loans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_branch_id UUID NOT NULL REFERENCES branches (id),
    to_branch_id UUID NOT NULL REFERENCES branches (id),
    from_balance_source_id UUID NOT NULL REFERENCES balance_sources (id),
    to_balance_source_id UUID NOT NULL REFERENCES balance_sources (id),
    amount NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
    external_ref TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    status branch_loan_status NOT NULL DEFAULT 'open',
    loan_group_id UUID NOT NULL,
    lender_out_transaction_id UUID NOT NULL REFERENCES transactions (id),
    borrower_in_transaction_id UUID NOT NULL REFERENCES transactions (id),
    settlement_group_id UUID,
    settlement_borrower_out_transaction_id UUID REFERENCES transactions (id),
    settlement_lender_in_transaction_id UUID REFERENCES transactions (id),
    created_by_user_id UUID REFERENCES users (id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    settled_at TIMESTAMPTZ,
    CHECK (from_branch_id <> to_branch_id)
);

CREATE INDEX idx_branch_loans_status ON branch_loans (status, created_at DESC);
CREATE INDEX idx_branch_loans_from ON branch_loans (from_branch_id, status);
CREATE INDEX idx_branch_loans_to ON branch_loans (to_branch_id, status);