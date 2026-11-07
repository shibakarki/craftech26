import { CardGridSkeleton } from "@/components/Skeletons";
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { SearchAndFilter } from './SearchAndFilter';
import BuildCard from './BuildCard';
import type { Tables } from '@/integrations/supabase/types';

type Build = Tables<'builds'>;

export const EnhancedFeaturedBuilds = () => {
  const [builds, setBuilds] = useState<Build[]>([]);
  const [filteredBuilds, setFilteredBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('yt-newest');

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
        .eq('is_public', true)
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
        case 'yt-newest': {
          const dateA = a.yt_published_at || '';
          const dateB = b.yt_published_at || '';
          if (dateA && dateB) return new Date(dateB).getTime() - new Date(dateA).getTime();
          if (dateA) return -1;
          if (dateB) return 1;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        case 'yt-oldest': {
          const dateA = a.yt_published_at || '';
          const dateB = b.yt_published_at || '';
          if (dateA && dateB) return new Date(dateA).getTime() - new Date(dateB).getTime();
          if (dateA) return -1;
          if (dateB) return 1;
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        }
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


  if (loading) {
    return (
      <section id="builds" className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <CardGridSkeleton count={3} />
        </div>
      </section>
    );
  }

  return (
    <section id="builds" className="py-20 bg-background">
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
          Showing {Math.min(filteredBuilds.length, 3)} of {builds.length} builds
        </div>

        {/* Builds Grid - Show only 3 on homepage */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 gap-4 md:gap-6">
          {filteredBuilds.slice(0, 3).map((build) => (
            <BuildCard key={build.id} build={build} />
          ))}
        </div>

        {/* View More Button */}
        {filteredBuilds.length > 3 && (
          <div className="text-center mt-8">
            <Button
              onClick={() => window.location.href = '/builds'}
              className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-block font-bold"
            >
              View More Builds
            </Button>
          </div>
        )}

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