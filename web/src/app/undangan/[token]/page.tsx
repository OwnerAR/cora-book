import { Suspense } from "react";
import { UndanganClient } from "./UndanganClient";

async function UndanganWithToken({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <UndanganClient token={token} />;
}

export default function UndanganPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-muted">
          Memuat undangan…
        </div>
      }
    >
      <UndanganWithToken params={params} />
    </Suspense>
  );
}