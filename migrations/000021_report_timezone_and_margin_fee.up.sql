INSERT INTO app_settings (key, value)
VALUES ('report_timezone', 'Asia/Jakarta')
ON CONFLICT (key) DO NOTHING;

UPDATE transactions t
SET fee = vs.margin
FROM voucher_sales vs
WHERE t.status = 'active'
  AND t.direction = 'in'
  AND t.fee = 0
  AND vs.margin > 0
  AND t.sale_group_id IS NOT NULL
  AND vs.sale_group_id = t.sale_group_id
  AND vs.branch_id = t.branch_id
  AND t.product_type IN (
    'act_voucher_fisik',
    'voucher_ready_sale',
    'accessory',
    'fuel_retail'
  );