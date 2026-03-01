import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, User, Heart } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import { useFavorites } from '@/hooks/useFavorites';
import BuildCard from '@/components/BuildCard';
import AdminProfilePanel from '@/components/admin/AdminProfilePanel';
import type { Tables } from '@/integrations/supabase/types';

type Build = Tables<'builds'>;

interface UserProfileData {
  user_id: string;
  username: string;
  avatar_url?: string;
  created_at: string;
}

const UserProfile = () => {
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { favorites } = useFavorites();
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [favoriteBuilds, setFavoriteBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadUserProfile();
      if (!isAdmin) {
        loadFavoriteBuilds();
      } else {
        setLoading(false);
      }
    }
  }, [user, favorites, isAdmin]);

  const loadUserProfile = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      if (error) throw error;
      setProfile({
        user_id: data.user_id,
        username: data.username,
        avatar_url: data.avatar_url ?? undefined,
        created_at: data.created_at,
      });
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadFavoriteBuilds = async () => {
    if (!user || favorites.length === 0) {
      setFavoriteBuilds([]);
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('builds')
        .select('*')
        .in('id', favorites)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setFavoriteBuilds(data || []);
    } catch (error) {
      console.error('Error loading favorite builds:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">Sign In Required</h2>
              <p className="text-muted-foreground mb-6">Please sign in to view your profile.</p>
              <Button onClick={() => window.location.href = '/auth'}>Sign In</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (loading || !profile) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <Card><CardContent className="p-8 text-center text-muted-foreground">Loading profile...</CardContent></Card>
        </div>
      </div>
    );
  }

  // Admin profile — no favorites, show management panel
  if (isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <AdminProfilePanel />
        </div>
      </div>
    );
  }

  // Regular user profile with favorites
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <Card className="mb-8 block-shadow border-0">
          <CardContent className="p-8">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.username} className="w-full h-full rounded-full object-cover" />
                ) : (
                  <User className="w-8 h-8 text-primary" />
                )}
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold font-minecraft text-primary mb-2">{profile.username}</h1>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    Joined {new Date(profile.created_at).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-1">
                    <Heart className="w-4 h-4" />
                    {favorites.length} favorites
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="favorites" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 bg-muted/30">
            <TabsTrigger value="favorites">Favorite Builds ({favorites.length})</TabsTrigger>
            <TabsTrigger value="activity">Recent Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="favorites">
            {favoriteBuilds.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {favoriteBuilds.map((build) => (
                  <BuildCard key={build.id} build={build} />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <div className="text-6xl mb-4">💔</div>
                  <h3 className="text-xl font-semibold mb-2">No favorites yet</h3>
                  <p className="text-muted-foreground mb-4">Start exploring builds and add them to your favorites!</p>
                  <Button onClick={() => window.location.href = '/#featured'}>Browse Builds</Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="activity">
            <Card>
              <CardContent className="p-8 text-center">
                <div className="text-6xl mb-4">🚧</div>
                <h3 className="text-xl font-semibold mb-2">Coming Soon</h3>
                <p className="text-muted-foreground">Activity tracking will be available in a future update.</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default UserProfile;
