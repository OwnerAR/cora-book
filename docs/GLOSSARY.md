# Glosarium Qora Book (UI ↔ API ↔ DB)

| Istilah UI (operator) | API / JSON | Database / kode |
|----------------------|------------|-----------------|
| Usaha / konter | `organizationSlug`, `organizationName` | `organizations` |
| Cabang | `cabangId`, `branch` | `branches` |
| Sumber uang | `balanceSourceId` | `balance_sources` |
| Kas laci, Saldo Payzone, dll. | `name` pada sumber uang | preset di seed cabang |
| Uang masuk / keluar | `direction` `in` / `out` | `transactions.direction` |
| Komisi / untung | `fee` | `transactions.fee` |
| Catat | menu `/` | `source_menu` `catat` |
| Admin usaha | `role` `admin` | `user_role` (scoped organisasi) |
| Super admin / platform | `role` `super_admin`, kode `qora-platform` | `users` + org sistem |
| Kasir | `role` `operator` | `user_role` |
| Paket / tagihan | `/admin/billing`, `planCode` | `billing_plans`, `organizations.plan_id` |
| Stok opname | rekonsiliasi stok | `stock_opname_stated` |
| Saldo riil (rekonsiliasi) | `statedBalance` | `reconciliation_stated` |

**Hindari di UI operator:** tenant, organization, debit/kredit, jurnal (kecuali mode lanjutan).

**Nav admin (disarankan):**

- Kelola sumber uang (bukan "Daftar akun" saja)
- Rekonsiliasi saldo & stok