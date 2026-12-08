import type {
  AuthConfig,
  BalanceSource,
  BalanceSummary,
  Branch,
  CreateTransactionPayload,
  BalanceSourceAdmin,
  DailyReport,
  ProductType,
  ReportSummaryDay,
  SecuritySettings,
  SMTPSettingsPublic,
  ActivationProfile,
  ProductVariant,
  StockLevel,
  Transaction,
  User,
  VoucherSale,
} from "./types";

const base = () =>
  (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(
    /\/$/,
    "",
  );

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base()}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    let message = "Permintaan gagal";
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const getAuthConfig = () => api<AuthConfig>("/api/auth/config");

export const login = (email: string, password: string) =>
  api<{ otpRequired: boolean; email?: string }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const verifyOtp = (email: string, code: string) =>
  api<{ ok: boolean }>("/api/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  });

export const logout = () =>
  api<{ ok: boolean }>("/api/auth/logout", { method: "POST" });

export const getMe = () => api<User>("/api/auth/me");

export const getBalanceSources = () =>
  api<BalanceSource[]>("/api/balance-sources");

export const getBalances = () => api<BalanceSummary[]>("/api/balances");

export const getTransactions = () =>
  api<Transaction[]>("/api/transactions");

export const getProductTypes = () =>
  api<ProductType[]>("/api/meta/product-types");

export const getAdminDailyReport = (date?: string) =>
  api<DailyReport>(
    date
      ? `/api/admin/reports/daily?date=${encodeURIComponent(date)}`
      : "/api/admin/reports/daily",
  );

export const getAdminReportTransactions = (from: string, to: string) =>
  api<Transaction[]>(
    `/api/admin/reports/transactions?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );

export const getAdminReportSummary = (from: string, to: string) =>
  api<ReportSummaryDay[]>(
    `/api/admin/reports/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );

export const getAdminBalanceSources = () =>
  api<BalanceSourceAdmin[]>("/api/admin/balance-sources");

export const patchOpeningBalance = (id: string, amount: string) =>
  api<{ ok: boolean }>(`/api/admin/balance-sources/${id}/opening-balance`, {
    method: "PATCH",
    body: JSON.stringify({ amount }),
  });

export const setTargetBalance = (
  id: string,
  targetBalance: string,
  note?: string,
) =>
  api<Transaction>(`/api/admin/balance-sources/${id}/set-balance`, {
    method: "POST",
    body: JSON.stringify({ targetBalance, note }),
  });

export const createTransaction = (payload: CreateTransactionPayload) =>
  api<Transaction>("/api/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getAdminUsers = () => api<User[]>("/api/admin/users");

export const createAdminUser = (body: {
  nama: string;
  email: string;
  nomorHp: string;
  password: string;
  role: string;
  cabangId: string;
}) =>
  api<User>("/api/admin/users", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const patchAdminUser = (
  id: string,
  body: Partial<{
    nama: string;
    nomorHp: string;
    role: string;
    cabangId: string;
    isActive: boolean;
    password: string;
  }>,
) =>
  api<{ ok: boolean }>(`/api/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });

export const getBranches = () => api<Branch[]>("/api/admin/branches");

export const createBranch = (name: string) =>
  api<Branch>("/api/admin/branches", {
    method: "POST",
    body: JSON.stringify({ name }),
  });

export const getSecuritySettings = () =>
  api<SecuritySettings>("/api/admin/settings/security");

export const patchSecuritySettings = (emailOtpRequired: boolean) =>
  api<SecuritySettings>("/api/admin/settings/security", {
    method: "PATCH",
    body: JSON.stringify({ emailOtpRequired }),
  });

export const getSmtpSettings = () =>
  api<SMTPSettingsPublic>("/api/admin/settings/smtp");

export const putSmtpSettings = (body: {
  host: string;
  port: number;
  username: string;
  password?: string;
  fromEmail: string;
  fromName: string;
  useTls: boolean;
}) =>
  api<{ ok: boolean }>("/api/admin/settings/smtp", {
    method: "PUT",
    body: JSON.stringify(body),
  });

export const testSmtp = (toEmail: string) =>
  api<{ ok: boolean }>("/api/admin/settings/smtp/test", {
    method: "POST",
    body: JSON.stringify({ toEmail }),
  });

export const getInventoryVariants = () =>
  api<ProductVariant[]>("/api/inventory/variants");

export const getInventoryStock = () =>
  api<StockLevel[]>("/api/inventory/stock");

export const getActivationProfiles = () =>
  api<ActivationProfile[]>("/api/inventory/activation-profiles");

export const sellActVoucher = (body: {
  blankVariantId: string;
  ppobSourceId: string;
  cashSourceId: string;
  ppobAmount: string;
  sellAmount: string;
  qty?: number;
  profileId?: string;
  externalRef?: string;
  note?: string;
}) =>
  api<VoucherSale>("/api/inventory/sell/act", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const sellReadyVoucher = (body: {
  readyVariantId: string;
  cashSourceId: string;
  sellAmount: string;
  qty?: number;
  note?: string;
}) =>
  api<VoucherSale>("/api/inventory/sell/ready", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const getAdminInventoryVariants = () =>
  api<ProductVariant[]>("/api/admin/inventory/variants");

export const createAdminVariant = (body: {
  name: string;
  provider: string;
  variantType: string;
  costPrice: string;
  defaultSellPrice?: string;
}) =>
  api<ProductVariant>("/api/admin/inventory/variants", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const getAdminInventoryStock = () =>
  api<StockLevel[]>("/api/admin/inventory/stock");

export const setAdminStock = (body: {
  variantId: string;
  branchId: string;
  qty: number;
}) =>
  api<{ ok: boolean }>("/api/admin/inventory/stock", {
    method: "PUT",
    body: JSON.stringify(body),
  });

export const getAdminActivationProfiles = () =>
  api<ActivationProfile[]>("/api/admin/inventory/activation-profiles");

export const createAdminActivationProfile = (body: {
  name: string;
  provider: string;
  blankVariantId: string;
  defaultPpobAmount: string;
  defaultSellPrice?: string;
}) =>
  api<ActivationProfile>("/api/admin/inventory/activation-profiles", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const getAdminVoucherSales = () =>
  api<VoucherSale[]>("/api/admin/inventory/voucher-sales");

export function formatRupiah(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return value.toString();
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

export const productTypeLabel = (value: string, types: ProductType[]) =>
  types.find((t) => t.value === value)?.label ?? value;