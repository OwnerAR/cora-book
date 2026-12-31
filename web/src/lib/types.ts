export type User = {
  id: string;
  nama: string;
  email: string;
  nomorHp: string;
  role: "admin" | "operator" | "super_admin";
  organizationId: string;
  organizationName?: string;
  organizationSlug?: string;
  cabangId: string;
  cabangName?: string;
  cabangIds?: string[];
  cabangOptions?: Branch[];
  isActive: boolean;
};

export type BalanceSource = {
  id: string;
  name: string;
  kind: string;
  provider?: string;
};

export type BalanceSummary = {
  balanceSourceId: string;
  balanceSourceName: string;
  provider?: string;
  kind: string;
  balance: string;
};

export type Transaction = {
  id: string;
  transactionNumber?: number;
  balanceSourceId: string;
  balanceSourceName?: string;
  direction: "in" | "out";
  productType: string;
  amount: string;
  fee: string;
  externalRef?: string;
  note?: string;
  createdAt: string;
  status?: "active" | "voided";
  saleGroupId?: string;
  voidedAt?: string;
  voidReason?: string;
  sourceMenu?: string;
  groupCount?: number;
  groupSources?: string;
  groupTotalAmount?: string;
};

export type PaginatedTransactions = {
  transactions: Transaction[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type TransactionCorrectionResult = {
  corrections: Transaction[];
  voided?: Transaction[];
  refund?: Transaction;
};

export type NotificationItem = {
  id: string;
  eventType:
    | "multiple_sessions"
    | "transaction_voided"
    | "transaction_refunded"
    | "transaction_void_requested"
    | "transaction_refund_requested";
  title: string;
  message: string;
  transactionId?: string;
  createdAt: string;
  readAt?: string;
};

export type OrganizationProfile = {
  id: string;
  name: string;
  slug: string;
  ownerName: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  businessType: string;
  description: string;
};

export type PatchOrganizationProfile = {
  name: string;
  ownerName: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  businessType: string;
  description: string;
};

export type OrganizationSummary = {
  id: string;
  name: string;
  slug: string;
  status: string;
  planCode: string;
  planName: string;
  planExpiresAt?: string;
  billingStatus: string;
  branchCount: number;
  userCount: number;
  createdAt: string;
};

export type BillingPlan = {
  id: string;
  code: string;
  name: string;
  priceIdr: number;
  durationDays: number;
  maxBranches: number;
  maxUsers: number;
  isActive: boolean;
  sortOrder: number;
};

export type BillingStatus = {
  planCode: string;
  planName: string;
  billingStatus: string;
  planExpiresAt?: string;
  branchCount: number;
  maxBranches: number;
  userCount: number;
  maxUsers: number;
  writeBlocked: boolean;
  graceDays: number;
  onlinePaymentEnabled: boolean;
};

export type BillingInvoice = {
  id: string;
  organizationName?: string;
  planCode: string;
  amountIdr: number;
  status: string;
  midtransOrderId: string;
  paidAt?: string;
  createdAt: string;
};

export type PlatformRegistrationSettings = {
  publicRegistrationEnabled: boolean;
};

export type PlatformBillingSettings = {
  clientKey: string;
  hasServerKey: boolean;
  isProduction: boolean;
  graceDays: number;
};

export type NotificationList = {
  notifications: NotificationItem[];
  unreadCount: number;
};

export type DailyReport = {
  date: string;
  totalIn: string;
  totalOut: string;
  totalFee: string;
  transactionCount: number;
  adjustmentCount?: number;
};

export type BalanceSourceAdmin = {
  id: string;
  name: string;
  kind: string;
  provider?: string;
  openingBalance: string;
  currentBalance: string;
};

export type ReconciliationOverviewRow = {
  branchId: string;
  branchName: string;
  negativeCount: number;
  varianceCount: number;
};

export type ReconciliationAccountRow = {
  balanceSourceId: string;
  name: string;
  kind: string;
  computedBalance: string;
  statedBalance?: string;
  variance?: string;
  note?: string;
  isNegative: boolean;
};

export type StockOpnameOverviewRow = {
  branchId: string;
  branchName: string;
  varianceCount: number;
};

export type StockOpnameRow = {
  variantId: string;
  variantName: string;
  computedQty: number;
  statedQty?: number;
  variance?: number;
  note?: string;
};

export type ConsignmentPayable = {
  id: string;
  branchId: string;
  supplierName: string;
  itemNote: string;
  saleAmount: string;
  commission: string;
  modalAmount: string;
  status: "open" | "settled";
  saleTransactionId?: string;
  settlementTransactionId?: string;
  createdAt: string;
  settledAt?: string;
};

export type ReportSummaryDay = {
  date: string;
  totalIn: string;
  totalOut: string;
  totalFee: string;
  transactionCount: number;
};

export type TransactionSaleContext = {
  kind?: string;
  itemName: string;
  profileName?: string;
  supplierName?: string;
  qty?: number;
};

export type ReportSummaryBranch = {
  branchId: string;
  branchName: string;
  totalIn: string;
  totalOut: string;
  totalFee: string;
  transactionCount: number;
};

export type ProductType = { value: string; label: string };

export type FeeRecommendation = {
  id: string;
  productType: string;
  amountMin: string;
  amountMax: string;
  recommendedFee: string;
};

export type BranchLoan = {
  id: string;
  fromBranchId: string;
  fromBranchName: string;
  toBranchId: string;
  toBranchName: string;
  fromBalanceSourceId: string;
  fromBalanceSourceName: string;
  toBalanceSourceId: string;
  toBalanceSourceName: string;
  amount: string;
  externalRef?: string;
  note?: string;
  status: "open" | "settled";
  createdAt: string;
  settledAt?: string;
};

export type CreateTransactionPayload = {
  balanceSourceId: string;
  modalSourceId?: string;
  inflowSourceId?: string;
  direction: "in" | "out";
  productType: string;
  amount: string;
  fee?: string;
  externalRef?: string;
  note?: string;
  isExpense?: boolean;
};

export type ConsignmentStock = {
  id: string;
  branchId: string;
  supplierName: string;
  productName: string;
  qty: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
};

export type ProfitLossByProduct = {
  productType: string;
  revenue: string;
  cogs: string;
  grossProfit: string;
  count: number;
};

export type ProfitLossReport = {
  from: string;
  to: string;
  revenue: string;
  cogs: string;
  grossProfit: string;
  operatingExpense: string;
  netProfit: string;
  byProduct: ProfitLossByProduct[];
};

export type FirebaseClientConfig = {
  enabled: boolean;
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  appId?: string;
  measurementId?: string;
  messagingSenderId?: string;
};

export type AuthConfig = {
  emailOtpRequired: boolean;
  smtpConfigured: boolean;
  publicRegistrationEnabled?: boolean;
  firebaseApp?: FirebaseClientConfig;
  firebaseLanding?: FirebaseClientConfig;
};

export type PlatformFirebaseSettings = {
  enabled: boolean;
  apiKey: string;
  authDomain: string;
  projectId: string;
  messagingSenderId: string;
  webAppId: string;
  webMeasurementId: string;
  landingAppId: string;
  landingMeasurementId: string;
  serviceAccountConfigured: boolean;
};

export type InvitationPreview = {
  email: string;
  organizationName: string;
  organizationSlug: string;
  role: string;
  expired: boolean;
  accepted: boolean;
};

export type Branch = { id: string; name: string };

export type SMTPSettingsPublic = {
  host: string;
  port: number;
  username: string;
  hasPassword: boolean;
  fromEmail: string;
  fromName: string;
  useTls: boolean;
};

export type GeneralSettings = { reportTimezone: string };

export type SecuritySettings = { emailOtpRequired: boolean };

export type AssistantSettingsPublic = {
  enabled: boolean;
  hasApiKey: boolean;
  model: string;
};

export type AssistantStatus = {
  enabled: boolean;
};

export type AssistantChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ProductVariant = {
  id: string;
  name: string;
  provider: string;
  variantType: "voucher_blank" | "voucher_ready" | "accessory" | "fuel_retail";
  costPrice: string;
  defaultSellPrice?: string;
  isActive: boolean;
};

export type StockLevel = {
  variantId: string;
  variantName?: string;
  branchId: string;
  qty: number;
};

export type StockBatch = {
  id: string;
  variantId: string;
  variantName?: string;
  branchId: string;
  qtyRemaining: number;
  unitCost: string;
  receivedAt: string;
  note?: string;
};

export type ActivationProfile = {
  id: string;
  name: string;
  provider: string;
  blankVariantId: string;
  blankVariantName?: string;
  defaultPpobAmount: string;
  defaultSellPrice?: string;
  isActive: boolean;
};

export type VoucherSale = {
  id: string;
  saleGroupId: string;
  kind: string;
  blankCost?: string;
  ppobAmount?: string;
  readyCost?: string;
  totalCost: string;
  sellAmount: string;
  margin: string;
  qty: number;
  note?: string;
  createdAt: string;
  profileName?: string;
  readyVariantName?: string;
};