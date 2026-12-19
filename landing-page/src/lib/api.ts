export type PublicBillingPlan = {
  code: string;
  name: string;
  priceIdr: number;
  durationDays: number;
  maxBranches: number;
  maxUsers: number;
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
  publicRegistrationEnabled: boolean;
  firebaseApp?: FirebaseClientConfig;
  firebaseLanding?: FirebaseClientConfig;
};

function apiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080").replace(
    /\/$/,
    "",
  );
}

export async function getPublicPlans(): Promise<PublicBillingPlan[]> {
  const res = await fetch(`${apiBase()}/api/public/plans`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) {
    throw new Error("Gagal memuat paket harga");
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function getAuthConfig(): Promise<AuthConfig> {
  const res = await fetch(`${apiBase()}/api/auth/config`, {
    cache: "no-store",
  });
  if (!res.ok) {
    return { emailOtpRequired: false, publicRegistrationEnabled: false };
  }
  return res.json();
}