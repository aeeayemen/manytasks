import { SimulationProvider } from "@/context/SimulationContext";
import { PlatformShell } from "@/components/PlatformShell";
import { DashboardApp } from "@/components/DashboardApp";
import { ToastContainer } from "@/components/ToastContainer";

export default function Home() {
  return (
    <SimulationProvider>
      <PlatformShell>
        <DashboardApp />
        <ToastContainer />
      </PlatformShell>
    </SimulationProvider>
  );
}
