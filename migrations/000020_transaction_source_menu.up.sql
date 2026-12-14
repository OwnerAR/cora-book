ALTER TABLE transactions
    ADD COLUMN source_menu TEXT;

UPDATE transactions t
SET source_menu = CASE
    WHEN t.product_type IN ('act_voucher_fisik', 'voucher_ready_sale') THEN 'jual_stok'
    WHEN t.product_type = 'fuel_purchase' THEN 'stok'
    WHEN t.product_type = 'consignment' THEN 'titip_jual'
    WHEN t.product_type = 'pinjaman_antar_cabang' THEN 'pinjam_saldo'
    WHEN t.product_type IN ('penyesuaian_saldo', 'saldo_awal') THEN 'saldo'
    WHEN t.product_type IN ('koreksi_batal', 'koreksi_refund') THEN 'koreksi'
    WHEN t.product_type IN ('accessory', 'fuel_retail') AND EXISTS (
        SELECT 1 FROM voucher_sales vs
        WHERE vs.sale_group_id = t.sale_group_id AND vs.branch_id = t.branch_id
    ) THEN 'jual_stok'
    WHEN t.product_type IN ('cash_withdrawal', 'transfer') AND t.sale_group_id IS NOT NULL THEN 'lakupandai'
    ELSE 'catat'
END
WHERE t.source_menu IS NULL;
