import Navigation from "@/components/Navigation";
import UserProfile from "@/components/UserProfile";
import AdminProfilePanel from "@/components/admin/AdminProfilePanel";
import { useAdminMode } from "@/contexts/AdminModeContext";
import { PageSkeleton } from "@/components/Skeletons";

const Profile = () => {
  const { isAdmin, adminLoading } = useAdminMode();

  if (adminLoading) return <PageSkeleton />;

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="pt-16">
        {isAdmin ? (
          <div className="container mx-auto px-4 py-8">
            <AdminProfilePanel />
          </div>
        ) : (
          <UserProfile />
        )}
      </div>
    </div>
  );
};

export default Profile;
