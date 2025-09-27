import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export const useFavorites = () => {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // Load user's favorites
  useEffect(() => {
    if (user) {
      loadFavorites();
    } else {
      setFavorites([]);
    }
  }, [user]);

  const loadFavorites = async () => {
    if (!user) return;

    try {
      setLoading(true);
      // Use generic query until types are updated
      const { data, error } = await (supabase as any)
        .from('user_favorites')
        .select('build_id')
        .eq('user_id', user.id);

      if (error) throw error;
      
      setFavorites(data?.map((fav: any) => fav.build_id) || []);
    } catch (error) {
      console.error('Error loading favorites:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = async (buildId: string) => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to save favorites",
        variant: "destructive",
      });
      return;
    }

    const isFavorited = favorites.includes(buildId);

    try {
      if (isFavorited) {
        // Remove from favorites
        const { error } = await (supabase as any)
          .from('user_favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('build_id', buildId);

        if (error) throw error;

        setFavorites(prev => prev.filter(id => id !== buildId));
        toast({
          title: "Removed from favorites",
          description: "Build has been removed from your favorites",
        });
      } else {
        // Add to favorites
        const { error } = await (supabase as any)
          .from('user_favorites')
          .insert([{ user_id: user.id, build_id: buildId }]);

        if (error) throw error;

        setFavorites(prev => [...prev, buildId]);
        toast({
          title: "Added to favorites",
          description: "Build has been added to your favorites",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update favorites",
        variant: "destructive",
      });
    }
  };

  const isFavorited = (buildId: string) => favorites.includes(buildId);

  return {
    favorites,
    loading,
    toggleFavorite,
    isFavorited,
  };
};