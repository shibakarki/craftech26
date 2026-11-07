import { ListSkeleton } from "@/components/Skeletons";
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import Navigation from '@/components/Navigation';
import BuildRequestsManager from '@/components/admin/BuildRequestsManager';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const BuildRequests = () => {
  const { user } = useAuth();
  const { isAdmin, loading } = useAdmin();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    console.log('BuildRequests - Admin check:', { loading, user: !!user, isAdmin });
    if (!loading && user && !isAdmin) {
      console.log('BuildRequests - Redirecting to / because not admin');
      navigate('/');
    }
  }, [isAdmin, loading, user, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="p-6 text-center">
              <ListSkeleton rows={5} />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Badge variant="secondary" className="bg-accent text-accent-foreground">
              Admin Panel
            </Badge>
          </div>
          <h1 className="text-4xl font-bold text-primary font-minecraft">
            BUILD REQUESTS
          </h1>
          <p className="text-muted-foreground mt-2">
            Review and approve community screenshot submissions
          </p>
        </div>
        <BuildRequestsManager />
      </div>
    </div>
  );
};

export default BuildRequests;
