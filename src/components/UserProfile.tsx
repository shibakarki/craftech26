import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Download, Play, Calendar, User, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useFavorites } from '@/hooks/useFavorites';
import { toast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';

type Build = Tables<'builds'>;
type Profile = Tables<'profiles'>;

interface UserProfileData {
  user_id: string;
  username: string;
  avatar_url?: string;
  created_at: string;
  favoriteBuilds: Build[];
  totalFavorites: number;
}

const UserProfile = () => {
  const { user } = useAuth();
  const { favorites } = useFavorites();
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [favoriteBuilds, setFavoriteBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadUserProfile();
      loadFavoriteBuilds();
    }
  }, [user, favorites]);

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
        avatar_url: data.avatar_url,
        created_at: data.created_at,
        favoriteBuilds: [],
        totalFavorites: favorites.length,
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

  const handleDownload = (url: string, filename: string) => {
    if (!url) return;
    window.open(url, '_blank');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">Sign In Required</h2>
              <p className="text-muted-foreground mb-6">
                Please sign in to view your profile and favorites.
              </p>
              <Button onClick={() => window.location.href = '/auth'}>
                Sign In
              </Button>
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
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              Loading profile...
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Profile Header */}
        <Card className="mb-8 block-shadow border-0">
          <CardContent className="p-8">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.username}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 text-primary" />
                )}
              </div>
              
              <div className="flex-1">
                <h1 className="text-3xl font-bold font-minecraft text-primary mb-2">
                  {profile.username}
                </h1>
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

        {/* Profile Content */}
        <Tabs defaultValue="favorites" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 bg-muted/30">
            <TabsTrigger value="favorites" className="font-medium">
              Favorite Builds ({favorites.length})
            </TabsTrigger>
            <TabsTrigger value="activity" className="font-medium">
              Recent Activity
            </TabsTrigger>
          </TabsList>

          <TabsContent value="favorites">
            {favoriteBuilds.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {favoriteBuilds.map((build) => (
                  <Card key={build.id} className="hover-lift block-shadow border-0 bg-card-pattern flex flex-col">
                    <div className="relative">
                      {build.thumbnail_url ? (
                        <img
                          src={build.thumbnail_url}
                          alt={build.title}
                          className="w-full h-32 object-cover"
                        />
                      ) : (
                        <div className="w-full h-32 bg-muted flex items-center justify-center">
                          <div className="text-muted-foreground text-center">
                            <div className="text-3xl mb-1">🏗️</div>
                          </div>
                        </div>
                      )}
                    </div>

                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-minecraft line-clamp-1">
                        {build.title}
                      </CardTitle>
                      {build.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {build.description}
                        </p>
                      )}
                    </CardHeader>

                    <CardContent className="space-y-2 flex-1 flex flex-col justify-end pt-0">
                      {build.categories && build.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {build.categories.slice(0, 2).map((category, index) => (
                            <Badge key={index} variant="outline" className="text-xs px-1 py-0">
                              {category}
                            </Badge>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-col gap-1">
                        {build.schematic_file_url && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full text-xs h-8"
                            onClick={() => handleDownload(build.schematic_file_url!, `${build.title}.litematic`)}
                          >
                            <FileText className="mr-1 h-3 w-3" />
                            Schematic
                          </Button>
                        )}
                        
                        {build.world_file_url && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full text-xs h-8"
                            onClick={() => handleDownload(build.world_file_url!, `${build.title}.zip`)}
                          >
                            <Download className="mr-1 h-3 w-3" />
                            World
                          </Button>
                        )}
                        
                        {build.youtube_link && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full text-xs h-8"
                            onClick={() => window.open(build.youtube_link!, '_blank')}
                          >
                            <Play className="mr-1 h-3 w-3" />
                            Tutorial
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <div className="text-6xl mb-4">💔</div>
                  <h3 className="text-xl font-semibold mb-2">No favorites yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Start exploring builds and add them to your favorites!
                  </p>
                  <Button onClick={() => window.location.href = '/#featured'}>
                    Browse Builds
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="activity">
            <Card>
              <CardContent className="p-8 text-center">
                <div className="text-6xl mb-4">🚧</div>
                <h3 className="text-xl font-semibold mb-2">Coming Soon</h3>
                <p className="text-muted-foreground">
                  Activity tracking and history will be available in a future update.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default UserProfile;