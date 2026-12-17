import { SiteHeader } from "@/components/landing/SiteHeader";
import { Hero } from "@/components/landing/Hero";
import { Features } from "@/components/landing/Features";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Pricing } from "@/components/landing/Pricing";
import { FAQ } from "@/components/landing/FAQ";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { getAuthConfig, getPublicPlans, type PublicBillingPlan } from "@/lib/api";

export const revalidate = 60;

export default async function HomePage() {
  let plans: PublicBillingPlan[] | null = null;
  try {
    plans = await getPublicPlans();
  } catch {
    plans = null;
  }

  const authConfig = await getAuthConfig();
  const publicRegistrationEnabled = !!authConfig.publicRegistrationEnabled;

  return (
    <>
      <SiteHeader publicRegistrationEnabled={publicRegistrationEnabled} />
      <main>
        <Hero publicRegistrationEnabled={publicRegistrationEnabled} />
        <Features />
        <HowItWorks />
        <Pricing plans={plans} publicRegistrationEnabled={publicRegistrationEnabled} />
        <FAQ />
      </main>
      <SiteFooter />
    </>
  );
}