-- Pulihkan saldo setelah bug batalkan lama (void + koreksi_batal aktif = double).
-- Jalankan sekali per database setelah deploy perbaikan void.

UPDATE transactions k
SET status = 'voided',
  voided_at = COALESCE(k.voided_at, now()),
  void_reason = COALESCE(NULLIF(k.void_reason, ''), 'Pembersihan pembalik ganda')
WHERE k.product_type = 'koreksi_batal'
  AND k.status = 'active'
  AND EXISTS (
    SELECT 1 FROM transactions o
    WHERE o.id = k.corrects_transaction_id AND o.status = 'voided'
  );