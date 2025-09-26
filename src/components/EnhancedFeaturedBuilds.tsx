import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, Play, Heart, ExternalLink, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useFavorites } from '@/hooks/useFavorites';
import { SearchAndFilter } from './SearchAndFilter';
import type { Tables } from '@/integrations/supabase/types';

type Build = Tables<'builds'>;

export const EnhancedFeaturedBuilds = () => {
  const [builds, setBuilds] = useState<Build[]>([]);
  const [filteredBuilds, setFilteredBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('newest');
  
  const { toggleFavorite, isFavorited } = useFavorites();

  useEffect(() => {
    fetchBuilds();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [builds, searchQuery, selectedCategory, selectedTags, sortBy]);

  const fetchBuilds = async () => {
    try {
      const { data, error } = await supabase
        .from('builds')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBuilds(data || []);
    } catch (error) {
      console.error('Error fetching builds:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...builds];

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(build =>
        build.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        build.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        build.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
        build.categories?.some(cat => cat.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Apply category filter
    if (selectedCategory) {
      filtered = filtered.filter(build =>
        build.categories?.includes(selectedCategory)
      );
    }

    // Apply tags filter
    if (selectedTags.length > 0) {
      filtered = filtered.filter(build =>
        selectedTags.every(tag => build.tags?.includes(tag))
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'oldest':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'title':
          return a.title.localeCompare(b.title);
        case 'title-desc':
          return b.title.localeCompare(a.title);
        default:
          return 0;
      }
    });

    setFilteredBuilds(filtered);
  };

  const getAllCategories = () => {
    const categories = builds.flatMap(build => build.categories || []);
    return [...new Set(categories)].sort();
  };

  const getAllTags = () => {
    const tags = builds.flatMap(build => build.tags || []);
    return [...new Set(tags)].sort();
  };

  const handleDownload = async (url: string, filename: string) => {
    if (!url) return;
    
    try {
      // Track download
      // Could add download tracking to database here
      
      // Open download in new tab
      window.open(url, '_blank');
    } catch (error) {
      console.error('Download error:', error);
    }
  };

  if (loading) {
    return (
      <section id="featured" className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center text-muted-foreground">Loading builds...</div>
        </div>
      </section>
    );
  }

  return (
    <section id="featured" className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 mb-4">
            <Badge variant="secondary" className="rounded-block font-bold px-4 py-2">
              Featured Builds
            </Badge>
          </div>
          <h2 className="text-4xl font-bold font-minecraft text-primary mb-4">
            AMAZING BUILDS
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover incredible Minecraft builds created by our community. Download schematics, 
            world files, and follow video tutorials to recreate them in your own world.
          </p>
        </div>

        {/* Search and Filter */}
        <div className="mb-8">
          <SearchAndFilter
            onSearch={setSearchQuery}
            onCategoryFilter={setSelectedCategory}
            onTagFilter={setSelectedTags}
            onSortChange={setSortBy}
            availableCategories={getAllCategories()}
            availableTags={getAllTags()}
            selectedCategory={selectedCategory}
            selectedTags={selectedTags}
            sortBy={sortBy}
          />
        </div>

        {/* Results Count */}
        <div className="mb-6 text-sm text-muted-foreground">
          Showing {filteredBuilds.length} of {builds.length} builds
        </div>

        {/* Builds Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredBuilds.map((build) => (
            <Card 
              key={build.id} 
              className="hover-lift overflow-hidden block-shadow border-0 bg-card-pattern group"
            >
              <div className="relative">
                {build.thumbnail_url ? (
                  <img
                    src={build.thumbnail_url}
                    alt={build.title}
                    className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-48 bg-muted flex items-center justify-center">
                    <div className="text-muted-foreground text-center">
                      <div className="text-4xl mb-2">🏗️</div>
                      <div className="text-sm">No image available</div>
                    </div>
                  </div>
                )}
                
                {/* Favorite Button */}
                <Button
                  size="sm"
                  variant="secondary"
                  className={`absolute top-2 right-2 p-2 h-auto rounded-full ${
                    isFavorited(build.id) ? 'text-red-500 bg-white/90' : 'text-muted-foreground bg-white/70'
                  } hover:bg-white/90 transition-colors`}
                  onClick={() => toggleFavorite(build.id)}
                >
                  <Heart className={`h-4 w-4 ${isFavorited(build.id) ? 'fill-current' : ''}`} />
                </Button>
              </div>

              <CardHeader>
                <CardTitle className="text-xl font-minecraft line-clamp-2">
                  {build.title}
                </CardTitle>
                {build.description && (
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {build.description}
                  </p>
                )}
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Categories */}
                {build.categories && build.categories.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {build.categories.slice(0, 3).map((category, index) => (
                      <Badge 
                        key={index} 
                        variant="outline" 
                        className="text-xs rounded-block border-primary/20"
                      >
                        {category}
                      </Badge>
                    ))}
                    {build.categories.length > 3 && (
                      <Badge variant="outline" className="text-xs rounded-block border-primary/20">
                        +{build.categories.length - 3}
                      </Badge>
                    )}
                  </div>
                )}

                {/* Tags */}
                {build.tags && build.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {build.tags.slice(0, 4).map((tag, index) => (
                      <Badge 
                        key={index} 
                        variant="secondary" 
                        className="text-xs rounded-block bg-accent/30 text-accent-foreground"
                      >
                        #{tag}
                      </Badge>
                    ))}
                    {build.tags.length > 4 && (
                      <Badge variant="secondary" className="text-xs rounded-block bg-accent/30 text-accent-foreground">
                        +{build.tags.length - 4}
                      </Badge>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2">
                  {build.schematic_file_url && (
                    <Button
                      size="sm"
                      className="flex-1 rounded-block font-medium"
                      onClick={() => handleDownload(build.schematic_file_url!, `${build.title}.litematic`)}
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Schematic
                    </Button>
                  )}
                  
                  {build.world_file_url && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 rounded-block font-medium border-primary/20 hover:bg-primary/10"
                      onClick={() => handleDownload(build.world_file_url!, `${build.title}-world.zip`)}
                    >
                      <Download className="mr-2 h-4 w-4" />
                      World
                    </Button>
                  )}
                  
                  {build.youtube_link && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 rounded-block font-medium border-accent/20 hover:bg-accent/10"
                      onClick={() => window.open(build.youtube_link!, '_blank')}
                    >
                      <Play className="mr-2 h-4 w-4" />
                      Tutorial
                    </Button>
                  )}
                </div>

                {/* Build Info */}
                <div className="text-xs text-muted-foreground pt-2 border-t border-border/50">
                  Added {new Date(build.created_at).toLocaleDateString()}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* No Results */}
        {filteredBuilds.length === 0 && !loading && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold mb-2">No builds found</h3>
            <p className="text-muted-foreground mb-4">
              Try adjusting your search criteria or browse all builds
            </p>
            <Button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory(null);
                setSelectedTags([]);
              }}
              variant="outline"
            >
              Clear Filters
            </Button>
          </div>
        )}
      </div>
    </section>
  );
};