import type {
  AuthConfig,
  BalanceSource,
  BalanceSummary,
  Branch,
  CreateTransactionPayload,
  BalanceSourceAdmin,
  DailyReport,
  GeneralSettings,
  ProductType,
  ReportSummaryDay,
  SecuritySettings,
  SMTPSettingsPublic,
  AssistantSettingsPublic,
  AssistantStatus,
  AssistantChatMessage,
  ActivationProfile,
  ProductVariant,
  StockLevel,
  StockBatch,
  Transaction,
  PaginatedTransactions,
  TransactionCorrectionResult,
  User,
  VoucherSale,
  FeeRecommendation,
  ConsignmentPayable,
  ConsignmentStock,
  BranchLoan,
  NotificationList,
} from "./types";

const base = () =>
  (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(
    /\/$/,
    "",
  );

export const eventsStreamUrl = () => `${base()}/api/events/stream`;

/** API Go kadang mengirim `null` untuk daftar kosong; hindari `.length` / `.map` pada null. */
export function ensureArray<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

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

async function apiList<T>(path: string, init?: RequestInit): Promise<T[]> {
  const data = await api<T[] | null>(path, init);
  return ensureArray(data);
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

export const patchActiveCabang = (cabangId: string) =>
  api<User>("/api/auth/active-cabang", {
    method: "PATCH",
    body: JSON.stringify({ cabangId }),
  });

export const patchMyProfile = (body: {
  currentPassword: string;
  email?: string;
  newPassword?: string;
}) =>
  api<User>("/api/auth/me", {
    method: "PATCH",
    body: JSON.stringify(body),
  });

export const getBalanceSources = () =>
  apiList<BalanceSource>("/api/balance-sources");

export const getBalances = () => apiList<BalanceSummary>("/api/balances");

export const getTransactions = () => apiList<Transaction>("/api/transactions");

export const getTransactionsPaged = (params: {
  from?: string;
  to?: string;
  q?: string;
  page: number;
  limit: number;
}) => {
  const qs = new URLSearchParams();
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);
  if (params.q) qs.set("q", params.q);
  qs.set("page", String(params.page));
  qs.set("limit", String(params.limit));
  return api<PaginatedTransactions>(`/api/transactions/paged?${qs.toString()}`);
};

export const getTransactionGroup = (id: string) =>
  apiList<Transaction>(`/api/transactions/${encodeURIComponent(id)}/group`);

export const getTransactionSaleContext = (id: string) =>
  api<import("@/lib/types").TransactionSaleContext | null>(
    `/api/transactions/${encodeURIComponent(id)}/sale-context`,
  );

export const requestTransactionCorrection = (
  id: string,
  body: {
    type: "void" | "refund";
    reason: string;
    amount?: string;
  },
) =>
  api<{ ok: boolean }>(
    `/api/transactions/${encodeURIComponent(id)}/correction-request`,
    {
      method: "POST",
      body: JSON.stringify(body),
    },
  );

export const getNotifications = () =>
  api<NotificationList>("/api/notifications");

export const markNotificationRead = (id: string) =>
  api<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
  });

export const markAllNotificationsRead = () =>
  api<{ ok: boolean }>("/api/notifications/read-all", { method: "POST" });

export const getProductTypes = () =>
  apiList<ProductType>("/api/meta/product-types");

export const getFeeRecommendations = () =>
  apiList<FeeRecommendation>("/api/meta/fee-recommendations");

export const getAdminFeeRecommendations = () =>
  apiList<FeeRecommendation>("/api/admin/fee-recommendations");

export const createFeeRecommendation = (body: {
  productType: string;
  amountMin: string;
  amountMax: string;
  recommendedFee: string;
}) =>
  api<FeeRecommendation>("/api/admin/fee-recommendations", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const patchFeeRecommendation = (
  id: string,
  body: {
    productType: string;
    amountMin: string;
    amountMax: string;
    recommendedFee: string;
  },
) =>
  api<FeeRecommendation>(`/api/admin/fee-recommendations/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });

export const deleteFeeRecommendation = (id: string) =>
  api<{ ok: boolean }>(`/api/admin/fee-recommendations/${id}`, {
    method: "DELETE",
  });

export const getAdminDailyReport = (date?: string) =>
  api<DailyReport>(
    date
      ? `/api/admin/reports/daily?date=${encodeURIComponent(date)}`
      : "/api/admin/reports/daily",
  );

export const getAdminReportTransactions = (from: string, to: string) =>
  apiList<Transaction>(
    `/api/admin/reports/transactions?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );

export const voidAdminTransaction = (id: string, reason: string) =>
  api<TransactionCorrectionResult>(
    `/api/admin/transactions/${encodeURIComponent(id)}/void`,
    { method: "POST", body: JSON.stringify({ reason }) },
  );

export const refundAdminTransaction = (
  id: string,
  body: {
    amount: string;
    balanceSourceId?: string;
    note?: string;
    reason?: string;
  },
) =>
  api<TransactionCorrectionResult>(
    `/api/admin/transactions/${encodeURIComponent(id)}/refund`,
    { method: "POST", body: JSON.stringify(body) },
  );

export const getAdminReportSummary = (from: string, to: string) =>
  apiList<ReportSummaryDay>(
    `/api/admin/reports/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );

export const getAdminReportSummaryByBranch = (from: string, to: string) =>
  apiList<import("@/lib/types").ReportSummaryBranch>(
    `/api/admin/reports/summary-by-branch?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );

export const getAdminBalanceSources = (branchId?: string) => {
  const q = branchId ? `?branchId=${encodeURIComponent(branchId)}` : "";
  return apiList<BalanceSourceAdmin>(`/api/admin/balance-sources${q}`);
};

export const getBranchLoans = (status: "open" | "settled" | "", branchId?: string) => {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (branchId) params.set("branchId", branchId);
  const q = params.toString();
  return apiList<BranchLoan>(`/api/admin/branch-loans${q ? `?${q}` : ""}`);
};

export const createBranchLoan = (body: {
  fromBranchId: string;
  toBranchId: string;
  fromBalanceSourceId: string;
  toBalanceSourceId: string;
  amount: string;
  externalRef?: string;
  note?: string;
}) =>
  api<BranchLoan>("/api/admin/branch-loans", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const settleBranchLoan = (
  id: string,
  body?: { borrowerBalanceSourceId?: string; externalRef?: string; note?: string },
) =>
  api<BranchLoan>(`/api/admin/branch-loans/${id}/settle`, {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });

export const createBalanceSource = (body: {
  name: string;
  kind: string;
  provider?: string;
}) =>
  api<BalanceSource>("/api/admin/balance-sources", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const patchBalanceSource = (
  id: string,
  body: { name: string; provider?: string },
) =>
  api<BalanceSource>(`/api/admin/balance-sources/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });

export const deleteBalanceSource = (id: string) =>
  api<{ ok: boolean }>(`/api/admin/balance-sources/${id}`, {
    method: "DELETE",
  });

export const lakupandaiTarikTunai = (body: {
  lakupandaiSourceId: string;
  amount: string;
  fee: string;
  adminFee?: string;
  adminCashSourceId?: string;
  externalRef?: string;
  note?: string;
}) =>
  api<Transaction>("/api/agent/lakupandai/tarik-tunai", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const lakupandaiTransfer = (body: {
  bankSourceId: string;
  lakupandaiSourceId: string;
  amount: string;
  commission: string;
  adminFee?: string;
  adminCashSourceId?: string;
  externalRef?: string;
  note?: string;
}) =>
  api<{ ok: boolean }>("/api/agent/lakupandai/transfer", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const getConsignmentStock = (saleOnly = false) =>
  apiList<ConsignmentStock>(
    `/api/consignment/stock${saleOnly ? "?saleOnly=1" : ""}`,
  );

export const deleteAdminConsignmentStock = (id: string) =>
  api<{ ok: boolean }>(`/api/admin/consignment/stock/${id}`, {
    method: "DELETE",
  });

export const receiveConsignmentStock = (body: {
  supplierName: string;
  productName: string;
  qty: number;
  note?: string;
}) =>
  api<ConsignmentStock>("/api/consignment/stock/receive", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const patchAdminConsignmentStock = (
  id: string,
  body: { qty: number; note?: string },
) =>
  api<ConsignmentStock>(`/api/admin/consignment/stock/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });

export const recordConsignmentSale = (body: {
  stockId: string;
  saleAmount: string;
  commission: string;
  cashSourceId: string;
}) =>
  api<ConsignmentPayable>("/api/consignment/sales", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const getConsignmentPayables = (status = "open") =>
  apiList<ConsignmentPayable>(
    `/api/consignment/payables?status=${encodeURIComponent(status)}`,
  );

export const settleConsignmentPayable = (
  id: string,
  body: { cashSourceId: string; note?: string },
) =>
  api<ConsignmentPayable>(`/api/consignment/payables/${id}/settle`, {
    method: "POST",
    body: JSON.stringify(body),
  });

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

export const getReconciliationOverview = (asOf?: string) =>
  apiList<import("@/lib/types").ReconciliationOverviewRow>(
    `/api/admin/reconciliation/overview${asOf ? `?asOf=${encodeURIComponent(asOf)}` : ""}`,
  );

export const getReconciliationBranch = (branchId: string, asOf?: string) => {
  const q = new URLSearchParams({ branchId });
  if (asOf) q.set("asOf", asOf);
  return apiList<import("@/lib/types").ReconciliationAccountRow>(
    `/api/admin/reconciliation?${q.toString()}`,
  );
};

export const putReconciliationStated = (body: {
  asOf?: string;
  branchId: string;
  entries: { balanceSourceId: string; statedBalance: string; note?: string }[];
}) =>
  api<{ ok: boolean }>("/api/admin/reconciliation/stated", {
    method: "PUT",
    body: JSON.stringify(body),
  });

export const getStockOpnameOverview = (asOf?: string) =>
  apiList<import("@/lib/types").StockOpnameOverviewRow>(
    `/api/admin/reconciliation/stock-overview${asOf ? `?asOf=${encodeURIComponent(asOf)}` : ""}`,
  );

export const getStockOpnameBranch = (branchId: string, asOf?: string) => {
  const q = new URLSearchParams({ branchId });
  if (asOf) q.set("asOf", asOf);
  return apiList<import("@/lib/types").StockOpnameRow>(
    `/api/admin/reconciliation/stock?${q.toString()}`,
  );
};

export const putStockOpnameStated = (body: {
  asOf?: string;
  branchId: string;
  entries: { variantId: string; statedQty: number; note?: string }[];
}) =>
  api<{ ok: boolean }>("/api/admin/reconciliation/stock-stated", {
    method: "PUT",
    body: JSON.stringify(body),
  });

export const setTargetStockQty = (body: {
  branchId: string;
  variantId: string;
  targetQty: number;
  note?: string;
}) =>
  api<{ ok: boolean }>("/api/admin/inventory/stock/set-qty", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const createTransaction = (payload: CreateTransactionPayload) =>
  api<Transaction>("/api/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getAdminUsers = () => apiList<User>("/api/admin/users");

export const createAdminUser = (body: {
  nama: string;
  email: string;
  nomorHp: string;
  role: string;
  cabangId?: string;
  cabangIds?: string[];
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
    cabangIds?: string[];
    isActive: boolean;
    password: string;
  }>,
) =>
  api<{ ok: boolean }>(`/api/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });

export const getBranches = () => apiList<Branch>("/api/admin/branches");

export const createBranch = (name: string) =>
  api<Branch>("/api/admin/branches", {
    method: "POST",
    body: JSON.stringify({ name }),
  });

export const patchBranch = (id: string, name: string) =>
  api<Branch>(`/api/admin/branches/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });

export const deleteBranch = (id: string) =>
  api<{ ok: boolean }>(`/api/admin/branches/${id}`, {
    method: "DELETE",
  });

export const REPORT_TIMEZONE_OPTIONS = [
  { value: "Asia/Jakarta", label: "WIB — Asia/Jakarta" },
  { value: "Asia/Makassar", label: "WITA — Asia/Makassar" },
  { value: "Asia/Jayapura", label: "WIT — Asia/Jayapura" },
  { value: "UTC", label: "UTC" },
] as const;

export const getGeneralSettings = () =>
  api<GeneralSettings>("/api/admin/settings/general");

export const putGeneralSettings = (body: GeneralSettings) =>
  api<{ ok: boolean }>("/api/admin/settings/general", {
    method: "PUT",
    body: JSON.stringify(body),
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

export const getAssistantSettings = () =>
  api<AssistantSettingsPublic>("/api/admin/settings/assistant");

export const putAssistantSettings = (body: {
  enabled: boolean;
  apiKey?: string;
  model: string;
}) =>
  api<{ ok: boolean }>("/api/admin/settings/assistant", {
    method: "PUT",
    body: JSON.stringify(body),
  });

export const getAssistantStatus = () =>
  api<AssistantStatus>("/api/assistant/status");

/** Event SSE dari POST /api/assistant/chat?stream=1 */
export type AssistantSSEEvent =
  | { type: "delta"; content: string }
  | { type: "done" }
  | { type: "error"; message: string };

export async function streamAssistantChat(
  messages: AssistantChatMessage[],
  handlers: {
    onDelta: (chunk: string) => void;
    onDone?: () => void;
  },
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(
    `${base()}/api/assistant/chat?stream=1`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({ messages }),
      signal,
      cache: "no-store",
    },
  );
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
  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error("Streaming tidak didukung di browser ini");
  }

  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";
    for (const block of blocks) {
      for (const line of block.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const json = trimmed.slice(5).trim();
        if (!json) continue;
        const event = JSON.parse(json) as AssistantSSEEvent;
        if (event.type === "delta") handlers.onDelta(event.content);
        if (event.type === "error") throw new Error(event.message);
        if (event.type === "done") handlers.onDone?.();
      }
    }
  }
}

export const getInventoryVariants = () =>
  apiList<ProductVariant>("/api/inventory/variants");

export const getInventoryStock = () =>
  apiList<StockLevel>("/api/inventory/stock");

export const getActivationProfiles = () =>
  apiList<ActivationProfile>("/api/inventory/activation-profiles");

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
  apiList<ProductVariant>("/api/admin/inventory/variants");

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
  apiList<StockLevel>("/api/admin/inventory/stock");

export const receiveAdminStock = (body: {
  variantId: string;
  branchId: string;
  qty: number;
  unitCost?: string;
  cashSourceId?: string;
  totalPaid?: string;
  note?: string;
}) =>
  api<{ ok: boolean }>("/api/admin/inventory/stock/receive", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const getAdminStockBatches = () =>
  apiList<StockBatch>("/api/admin/inventory/stock/batches");

export const sellAccessory = (body: {
  variantId: string;
  cashSourceId: string;
  sellAmount: string;
  qty?: number;
  note?: string;
}) =>
  api<VoucherSale>("/api/inventory/sell/accessory", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const sellFuelRetail = (body: {
  variantId: string;
  cashSourceId: string;
  sellAmount: string;
  qty?: number;
  note?: string;
}) =>
  api<VoucherSale>("/api/inventory/sell/fuel", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const getAdminActivationProfiles = () =>
  apiList<ActivationProfile>("/api/admin/inventory/activation-profiles");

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
  apiList<VoucherSale>("/api/admin/inventory/voucher-sales");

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

const SOURCE_MENU_LABELS: Record<string, string> = {
  catat: "Menu Catat",
  lakupandai: "Menu Laku Pandai",
  titip_jual: "Menu Titip jual",
  jual_stok: "Menu Jual stok",
  stok: "Menu Stok",
  saldo: "Menu Saldo",
  pinjam_saldo: "Menu Pinjam saldo",
  koreksi: "Koreksi admin",
};

export const sourceMenuLabel = (value?: string) => {
  if (!value) return "—";
  return SOURCE_MENU_LABELS[value] ?? value;
};