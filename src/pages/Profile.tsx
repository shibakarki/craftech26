import Navigation from "@/components/Navigation";
import UserProfile from "@/components/UserProfile";

const Profile = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="pt-16">
        <UserProfile />
      </div>
    </div>
  );
};

export default Profile;