import { SimulationProvider } from "@/context/SimulationContext";
import { AdminDashboard } from "@/components/AdminDashboard";
import { ToastContainer } from "@/components/ToastContainer";

export default function AdminPage() {
  return (
    <SimulationProvider>
      <AdminDashboard />
      <ToastContainer />
    </SimulationProvider>
  );
}
