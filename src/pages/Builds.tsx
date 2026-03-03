import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import BuildCard from '@/components/BuildCard';
import CommentsSection from '@/components/CommentsSection';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Search, X } from 'lucide-react';
import { AdBanner, AdInFeed } from '@/components/ads';

interface Build {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  world_file_url?: string;
  schematic_file_url?: string;
  youtube_link?: string;
  tags: string[];
  categories: string[];
  created_at: string;
}

const Builds = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [builds, setBuilds] = useState<Build[]>([]);
  const [filteredBuilds, setFilteredBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [selectedBuildId, setSelectedBuildId] = useState<string | null>(null);
  
  const allCategories = Array.from(
    new Set(builds.flatMap(build => build.categories || []))
  );

  const allTags = Array.from(
    new Set(builds.flatMap(build => build.tags || []))
  );

  // Parse URL params on mount
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    const tagParam = searchParams.get('tag');
    
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    }
    if (tagParam) {
      setSelectedTag(tagParam);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchBuilds();
  }, []);

  const fetchBuilds = async () => {
    try {
      const { data, error } = await supabase
        .from('builds')
        .select('*')
        .eq('is_public', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBuilds(data || []);
      setFilteredBuilds(data || []);
    } catch (error) {
      console.error('Error fetching builds:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = builds;
    
    if (searchTerm) {
      filtered = filtered.filter(build =>
        build.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        build.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        build.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    if (selectedCategory && selectedCategory !== 'all') {
      filtered = filtered.filter(build =>
        build.categories?.some(cat => cat.toLowerCase() === selectedCategory.toLowerCase())
      );
    }

    if (selectedTag && selectedTag !== 'all') {
      // Match partial tags for flexibility (e.g., "modern" matches "modern", "modern house", etc.)
      filtered = filtered.filter(build =>
        build.tags?.some(tag => tag.toLowerCase().includes(selectedTag.toLowerCase()))
      );
    }
    
    setFilteredBuilds(filtered);
  }, [searchTerm, selectedCategory, selectedTag, builds]);

  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    const newParams = new URLSearchParams(searchParams);
    if (value === 'all') {
      newParams.delete('category');
    } else {
      newParams.set('category', value);
    }
    setSearchParams(newParams);
  };

  const handleTagChange = (value: string) => {
    setSelectedTag(value);
    const newParams = new URLSearchParams(searchParams);
    if (value === 'all') {
      newParams.delete('tag');
    } else {
      newParams.set('tag', value);
    }
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setSelectedTag('all');
    setSearchParams({});
  };

  const hasActiveFilters = searchTerm || selectedCategory !== 'all' || selectedTag !== 'all';

  const handleOpenComments = (buildId: string) => {
    setSelectedBuildId(buildId);
  };

  const handleCloseComments = () => {
    setSelectedBuildId(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 pt-24 pb-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl 3xl:text-6xl font-bold text-primary font-minecraft mb-4">
            MINECRAFT BUILDS
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Browse our collection of amazing Minecraft builds. Download schematics, world files, and watch video tutorials.
          </p>
        </div>

        <div className="mb-8 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                type="text"
                placeholder="Search builds..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={selectedCategory} onValueChange={handleCategoryChange}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {allCategories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedTag} onValueChange={handleTagChange}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="All Tags" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tags</SelectItem>
                {allTags.map((tag) => (
                  <SelectItem key={tag} value={tag}>
                    {tag}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Active Filters */}
          {hasActiveFilters && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted-foreground">Filters:</span>
              {selectedCategory !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  Category: {selectedCategory}
                  <button onClick={() => handleCategoryChange('all')} className="ml-1 hover:text-destructive">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              {selectedTag !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  Tag: {selectedTag}
                  <button onClick={() => handleTagChange('all')} className="ml-1 hover:text-destructive">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-6 px-2 text-xs">
                Clear All
              </Button>
            </div>
          )}
        </div>

        {/* Top Banner Ad */}
        <AdBanner adSlot="YOUR_BANNER_SLOT" />

        {loading ? (
          <div className="text-center py-12">
            <div className="text-muted-foreground">Loading builds...</div>
          </div>
        ) : filteredBuilds.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No builds found matching your criteria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 4k:grid-cols-5 gap-4 md:gap-6">
            {filteredBuilds.map((build, index) => (
              <>
                <BuildCard 
                  key={build.id} 
                  build={build}
                  onOpenComments={handleOpenComments}
                />
                {/* Insert in-feed ad after every 6 builds */}
                {(index + 1) % 6 === 0 && index !== filteredBuilds.length - 1 && (
                  <div key={`ad-${index}`} className="col-span-1 md:col-span-2 lg:col-span-3">
                    <AdInFeed adSlot="YOUR_INFEED_SLOT" />
                  </div>
                )}
              </>
            ))}
          </div>
        )}
      </main>
      
      {/* Comments Dialog */}
      <Dialog open={!!selectedBuildId} onOpenChange={handleCloseComments}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          {selectedBuildId && <CommentsSection buildId={selectedBuildId} />}
        </DialogContent>
      </Dialog>
      
      <Footer />
    </div>
  );
};

export default Builds;
