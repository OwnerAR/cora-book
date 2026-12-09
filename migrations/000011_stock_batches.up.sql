CREATE TABLE stock_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id UUID NOT NULL REFERENCES product_variants (id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches (id) ON DELETE CASCADE,
    qty_remaining INT NOT NULL CHECK (qty_remaining >= 0),
    unit_cost NUMERIC(18, 2) NOT NULL CHECK (unit_cost >= 0),
    received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    note TEXT NOT NULL DEFAULT ''
);

CREATE INDEX idx_stock_batches_fifo
    ON stock_batches (variant_id, branch_id, received_at, id);

INSERT INTO stock_batches (variant_id, branch_id, qty_remaining, unit_cost, received_at, note)
SELECT sl.variant_id,
       sl.branch_id,
       sl.qty,
       pv.cost_price,
       now(),
       'backfill'
FROM stock_levels sl
JOIN product_variants pv ON pv.id = sl.variant_id
WHERE sl.qty > 0
  AND pv.variant_type IN ('voucher_ready', 'accessory');