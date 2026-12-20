import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SimulationProvider } from "@/context/SimulationContext";
import { AdminDashboard } from "@/components/AdminDashboard";
import { ToastContainer } from "@/components/ToastContainer";
import { LoadingScreen } from "@/components/BrandAssets";

async function AdminRouteContent({
  params,
}: {
  params: Promise<{ adminSlug: string }>;
}) {
  const { adminSlug } = await params;
  const expectedSlug = process.env.ADMIN_ROUTE || "np-vault-control-9x";

  if (adminSlug !== expectedSlug) {
    notFound();
  }

  return (
    <SimulationProvider>
      <AdminDashboard />
      <ToastContainer />
    </SimulationProvider>
  );
}

export default function DynamicAdminPage({
  params,
}: {
  params: Promise<{ adminSlug: string }>;
}) {
  return (
    <Suspense fallback={<LoadingScreen message="جاري التحقق من المسار..." />}>
      <AdminRouteContent params={params} />
    </Suspense>
  );
}
