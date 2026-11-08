import { Navigate } from "react-router-dom";
import { PageSkeleton } from "@/components/Skeletons";
import { useAdmin } from "@/hooks/useAdmin";
import ToolkitFrame from "@/components/ToolkitFrame";

const AdminMaterialBuilder = () => {
  const { isAdmin, loading } = useAdmin();
  if (loading)
    return <PageSkeleton />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <ToolkitFrame tool="materials" title="Material List Builder" subtitle="Admin only · build and export material lists." />;
};

export default AdminMaterialBuilder;
