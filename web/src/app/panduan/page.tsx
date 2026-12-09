"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { GuideView } from "@/components/GuideView";
import { getMe } from "@/lib/api";
import { useAsyncMount } from "@/lib/useAsyncMount";

function PanduanContent() {
  const router = useRouter();
  const [showAdmin, setShowAdmin] = useState(false);

  useAsyncMount(async (isActive) => {
    try {
      const me = await getMe();
      if (isActive()) setShowAdmin(me.role === "admin");
    } catch {
      if (isActive()) router.replace("/login");
    }
  }, [router]);

  return <GuideView showAdmin={showAdmin} />;
}

export default function PanduanPage() {
  return (
    <AuthGate>
      <PanduanContent />
    </AuthGate>
  );
}