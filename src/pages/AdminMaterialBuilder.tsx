import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAdmin } from "@/hooks/useAdmin";
import ToolkitFrame from "@/components/ToolkitFrame";

const AdminMaterialBuilder = () => {
  const { isAdmin, loading } = useAdmin();
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  if (!isAdmin) return <Navigate to="/" replace />;
  return <ToolkitFrame tool="materials" title="Material List Builder" subtitle="Admin only · build and export material lists." />;
};

export default AdminMaterialBuilder;
