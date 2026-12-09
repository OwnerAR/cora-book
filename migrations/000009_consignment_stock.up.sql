CREATE TABLE consignment_stock (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches (id),
    supplier_name TEXT NOT NULL,
    product_name TEXT NOT NULL,
    qty INT NOT NULL DEFAULT 0 CHECK (qty >= 0),
    note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_consignment_stock_branch_supplier_product
    ON consignment_stock (branch_id, supplier_name, product_name);

ALTER TABLE consignment_payables
    ADD COLUMN consignment_stock_id UUID REFERENCES consignment_stock (id);