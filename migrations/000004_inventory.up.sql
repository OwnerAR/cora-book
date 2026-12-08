CREATE TYPE variant_type AS ENUM ('voucher_blank', 'voucher_ready', 'accessory');

CREATE TYPE voucher_sale_kind AS ENUM ('act_voucher_fisik', 'voucher_ready');

CREATE TABLE product_variants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT '',
    variant_type variant_type NOT NULL,
    cost_price NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
    default_sell_price NUMERIC(18, 2),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE stock_levels (
    variant_id UUID NOT NULL REFERENCES product_variants (id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches (id) ON DELETE CASCADE,
    qty INT NOT NULL DEFAULT 0 CHECK (qty >= 0),
    PRIMARY KEY (variant_id, branch_id)
);

CREATE TABLE stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id UUID NOT NULL REFERENCES product_variants (id) ON DELETE RESTRICT,
    branch_id UUID NOT NULL REFERENCES branches (id) ON DELETE RESTRICT,
    delta INT NOT NULL,
    reason TEXT NOT NULL,
    note TEXT,
    ref_sale_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_stock_movements_variant ON stock_movements (variant_id, created_at DESC);

CREATE TABLE voucher_activation_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT '',
    blank_variant_id UUID NOT NULL REFERENCES product_variants (id) ON DELETE RESTRICT,
    default_ppob_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    default_sell_price NUMERIC(18, 2),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE voucher_sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_group_id UUID NOT NULL,
    kind voucher_sale_kind NOT NULL,
    branch_id UUID NOT NULL REFERENCES branches (id),
    profile_id UUID REFERENCES voucher_activation_profiles (id),
    ready_variant_id UUID REFERENCES product_variants (id),
    blank_variant_id UUID REFERENCES product_variants (id),
    ppob_source_id UUID REFERENCES balance_sources (id),
    cash_source_id UUID NOT NULL REFERENCES balance_sources (id),
    qty INT NOT NULL DEFAULT 1 CHECK (qty > 0),
    blank_cost NUMERIC(18, 2) NOT NULL DEFAULT 0,
    ppob_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    ready_cost NUMERIC(18, 2) NOT NULL DEFAULT 0,
    total_cost NUMERIC(18, 2) NOT NULL,
    sell_amount NUMERIC(18, 2) NOT NULL,
    margin NUMERIC(18, 2) NOT NULL,
    external_ref TEXT,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_voucher_sales_branch_created ON voucher_sales (branch_id, created_at DESC);
CREATE INDEX idx_voucher_sales_group ON voucher_sales (sale_group_id);

ALTER TABLE transactions
    ADD COLUMN sale_group_id UUID;