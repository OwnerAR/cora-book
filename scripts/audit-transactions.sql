-- Audit saldo & duplikat transaksi (ganti PASTE_BRANCH_UUID, opsional filter note/ref)
-- Jalankan di psql dengan cabang aktif yang bermasalah.
-- Saldo app mengabaikan voided dan koreksi_batal aktif; jika masih selisih setelah batalkan lama, jalankan fix-legacy-koreksi-batal.sql

-- Delta aktif per akun (harus selaras dengan menu Saldo / dashboard)
SELECT bs.name, bs.id::text AS balance_source_id,
  bs.opening_balance
    + COALESCE(SUM(
        CASE
          WHEN t.direction = 'in' THEN t.amount + t.fee
          WHEN t.direction = 'out' THEN -(t.amount + t.fee)
          ELSE 0
        END
      ), 0) AS computed_balance
FROM balance_sources bs
LEFT JOIN transactions t
  ON t.balance_source_id = bs.id
  AND t.branch_id = bs.branch_id
  AND t.status = 'active'
  AND t.product_type <> 'koreksi_batal'
WHERE bs.branch_id = 'PASTE_BRANCH_UUID'::uuid
GROUP BY bs.id, bs.name, bs.opening_balance
ORDER BY bs.name;

-- Grup sale_group_id dengan lebih dari 2 baris aktif (split normal = 2)
SELECT sale_group_id::text, COUNT(*) AS cnt,
  MIN(created_at) AS first_at, MAX(created_at) AS last_at
FROM transactions
WHERE branch_id = 'PASTE_BRANCH_UUID'::uuid
  AND status = 'active'
  AND sale_group_id IS NOT NULL
  AND product_type NOT IN (
    'koreksi_batal', 'koreksi_refund', 'penyesuaian_saldo', 'saldo_awal', 'pinjaman_antar_cabang'
  )
GROUP BY sale_group_id
HAVING COUNT(*) > 2
ORDER BY last_at DESC;

-- Pembalik ganda untuk transaksi yang sama
SELECT corrects_transaction_id::text, COUNT(*) AS koreksi_rows
FROM transactions
WHERE branch_id = 'PASTE_BRANCH_UUID'::uuid
  AND status = 'active'
  AND product_type = 'koreksi_batal'
  AND corrects_transaction_id IS NOT NULL
GROUP BY corrects_transaction_id
HAVING COUNT(*) > 1;

-- Riwayat per catatan / referensi (sesuaikan filter)
SELECT created_at, id::text, direction, product_type, amount, fee, status::text,
  sale_group_id::text, corrects_transaction_id::text, external_ref, note
FROM transactions
WHERE branch_id = 'PASTE_BRANCH_UUID'::uuid
  AND (note ILIKE '%isi dana%' OR external_ref = 'PASTE_REF_OPTIONAL')
ORDER BY created_at;