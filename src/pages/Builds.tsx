import { CardGridSkeleton } from "@/components/Skeletons";
import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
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
import { Search, X, ChevronLeft, ChevronRight } from 'lucide-react';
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
  channel_name?: string;
  yt_published_at?: string;
}

const ITEMS_PER_PAGE = 18; // 6 rows × 3 columns

const Builds = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [builds, setBuilds] = useState<Build[]>([]);
  const [filteredBuilds, setFilteredBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [selectedBuildId, setSelectedBuildId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState<string>('yt-newest');
  
  const allCategories = Array.from(
    new Set(builds.flatMap(build => build.categories || []))
  );

  const allTags = Array.from(
    new Set(builds.flatMap(build => build.tags || []))
  );

  useEffect(() => {
    const categoryParam = searchParams.get('category');
    const tagParam = searchParams.get('tag');
    const pageParam = searchParams.get('page');
    
    if (categoryParam) setSelectedCategory(categoryParam);
    if (tagParam) setSelectedTag(tagParam);
    if (pageParam) setCurrentPage(parseInt(pageParam, 10) || 1);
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
      filtered = filtered.filter(build =>
        build.tags?.some(tag => tag.toLowerCase().includes(selectedTag.toLowerCase()))
      );
    }
    
    // Apply sorting
    filtered = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'oldest':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'title-asc':
          return a.title.localeCompare(b.title);
        case 'title-desc':
          return b.title.localeCompare(a.title);
        case 'yt-newest': {
          const dateA = a.yt_published_at || '';
          const dateB = b.yt_published_at || '';
          if (dateA && dateB) return new Date(dateB).getTime() - new Date(dateA).getTime();
          if (dateA) return -1;
          if (dateB) return 1;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        case 'yt-oldest': {
          const dateA2 = a.yt_published_at || '';
          const dateB2 = b.yt_published_at || '';
          if (dateA2 && dateB2) return new Date(dateA2).getTime() - new Date(dateB2).getTime();
          if (dateA2) return -1;
          if (dateB2) return 1;
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        }
        default:
          return 0;
      }
    });

    setFilteredBuilds(filtered);
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, selectedTag, sortBy, builds]);

  // Pagination logic
  const totalPages = Math.max(1, Math.ceil(filteredBuilds.length / ITEMS_PER_PAGE));
  const paginatedBuilds = filteredBuilds.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    const newParams = new URLSearchParams(searchParams);
    if (page === 1) {
      newParams.delete('page');
    } else {
      newParams.set('page', String(page));
    }
    setSearchParams(newParams);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    const newParams = new URLSearchParams(searchParams);
    if (value === 'all') newParams.delete('category');
    else newParams.set('category', value);
    newParams.delete('page');
    setSearchParams(newParams);
  };

  const handleTagChange = (value: string) => {
    setSelectedTag(value);
    const newParams = new URLSearchParams(searchParams);
    if (value === 'all') newParams.delete('tag');
    else newParams.set('tag', value);
    newParams.delete('page');
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setSelectedTag('all');
    setSearchParams({});
  };

  const hasActiveFilters = searchTerm || selectedCategory !== 'all' || selectedTag !== 'all';

  const handleOpenComments = (buildId: string) => setSelectedBuildId(buildId);
  const handleCloseComments = () => setSelectedBuildId(null);

  const getPageNumbers = () => {
    const pages: (number | 'ellipsis')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('ellipsis');
      for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
        pages.push(i);
      }
      if (currentPage < totalPages - 2) pages.push('ellipsis');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Browse Minecraft Builds — Craft &amp; Build</title>
        <meta name="description" content="Browse all Minecraft builds. Filter by category and tag, download schematics and world files, and watch tutorials." />
        <link rel="canonical" href="https://craftech26.lovable.app/builds" />
        <meta property="og:title" content="Browse Minecraft Builds — Craft & Build" />
        <meta property="og:description" content="All Minecraft builds with filters, schematics, world files, and video tutorials." />
        <meta property="og:url" content="https://craftech26.lovable.app/builds" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": "Minecraft Builds",
          "url": "https://craftech26.lovable.app/builds"
        })}</script>
      </Helmet>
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
                  <SelectItem key={category} value={category}>{category}</SelectItem>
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
                  <SelectItem key={tag} value={tag}>{tag}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="yt-newest">YT Upload (Newest)</SelectItem>
                <SelectItem value="yt-oldest">YT Upload (Oldest)</SelectItem>
                <SelectItem value="title-asc">Title (A-Z)</SelectItem>
                <SelectItem value="title-desc">Title (Z-A)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilters && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted-foreground">Filters:</span>
              {selectedCategory !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  Category: {selectedCategory}
                  <button onClick={() => handleCategoryChange('all')} className="ml-1 hover:text-destructive" aria-label={`Remove category filter ${selectedCategory}`}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              {selectedTag !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  Tag: {selectedTag}
                  <button onClick={() => handleTagChange('all')} className="ml-1 hover:text-destructive" aria-label={`Remove tag filter ${selectedTag}`}>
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

        <AdBanner />

        <h2 className="sr-only">Explore all builds</h2>
        {loading ? (
          <div className="text-center py-12">
            <CardGridSkeleton />
          </div>
        ) : filteredBuilds.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No builds found matching your criteria.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 4k:grid-cols-5 gap-4 md:gap-6">
              {paginatedBuilds.map((build, index) => (
                <div key={build.id}>
                  <BuildCard 
                    build={build}
                    onOpenComments={handleOpenComments}
                  />
                  {(index + 1) % 6 === 0 && index !== paginatedBuilds.length - 1 && (
                    <div className="col-span-1 md:col-span-2 lg:col-span-3 mt-4">
                      <AdInFeed />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav className="flex items-center justify-center gap-1 mt-8" aria-label="Pagination">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="gap-1"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">Previous</span>
                </Button>

                <div className="flex items-center gap-1">
                  {getPageNumbers().map((page, idx) =>
                    page === 'ellipsis' ? (
                      <span key={`ellipsis-${idx}`} className="px-2 text-muted-foreground">…</span>
                    ) : (
                      <Button
                        key={page}
                        variant={currentPage === page ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handlePageChange(page)}
                        className="w-9 h-9"
                      >
                        {page}
                      </Button>
                    )
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="gap-1"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </nav>
            )}

            <p className="text-center text-xs text-muted-foreground mt-3">
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filteredBuilds.length)} of {filteredBuilds.length} builds
            </p>
          </>
        )}
      </main>
      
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
