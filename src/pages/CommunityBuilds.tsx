import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { supabase } from '@/integrations/supabase/client';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { User, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import ImageViewer from '@/components/SubmissionImageViewer';
import { AdBanner, AdInFeed } from '@/components/ads';

interface SubmissionImage {
  id: string;
  image_url: string;
  display_order: number;
}

interface Submission {
  id: string;
  title: string;
  description: string;
  image_url: string;
  created_at: string;
  username?: string;
  profiles?: {
    username: string;
  };
  images?: SubmissionImage[];
}

const ITEMS_PER_PAGE = 16; // 4 cols × 4 rows

const CommunityBuilds = () => {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    fetchAllSubmissions();
  }, []);

  const fetchAllSubmissions = async () => {
    try {
      const { data: submissionsData, error: submissionsError } = await supabase
        .from('community_submissions_public')
        .select('*')
        .order('created_at', { ascending: false });

      if (submissionsError) throw submissionsError;

      if (submissionsData && submissionsData.length > 0) {
        const submissionIds = submissionsData.map(s => s.id);

        const { data: imagesData } = await supabase
          .from('community_submission_images')
          .select('id, submission_id, image_url, display_order')
          .in('submission_id', submissionIds)
          .order('display_order', { ascending: true });

        const imagesMap = new Map<string, SubmissionImage[]>();
        
        imagesData?.forEach(img => {
          if (!imagesMap.has(img.submission_id)) {
            imagesMap.set(img.submission_id, []);
          }
          imagesMap.get(img.submission_id)?.push({
            id: img.id,
            image_url: img.image_url,
            display_order: img.display_order
          });
        });
        
        const enrichedData = submissionsData.map(submission => ({
          ...submission,
          profiles: { username: submission.username || 'Anonymous' },
          images: imagesMap.get(submission.id) || []
        }));

        setSubmissions(enrichedData);
      }
    } catch (error) {
      console.error('Error fetching submissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(submissions.length / ITEMS_PER_PAGE));
  const paginatedSubmissions = submissions.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
        <title>Community Minecraft Builds — Craft &amp; Build</title>
        <meta name="description" content="Minecraft builds shared by the Craft &amp; Build community. Browse showcase submissions from creators around the world." />
        <link rel="canonical" href="https://craftech.lovable.app/community-builds" />
        <meta property="og:title" content="Community Minecraft Builds — Craft & Build" />
        <meta property="og:description" content="Showcase submissions from Minecraft creators around the world." />
        <meta property="og:url" content="https://craftech.lovable.app/community-builds" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": "Community Minecraft Builds",
          "url": "https://craftech.lovable.app/community-builds"
        })}</script>
      </Helmet>
      <Navigation />
      
      <main className="container mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold font-minecraft text-primary mb-4">
            COMMUNITY BUILD IDEAS
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Browse all the amazing builds shared by our community members
          </p>
        </div>

        <AdBanner adSlot="YOUR_BANNER_SLOT" />

        {loading ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground">Loading builds...</p>
          </div>
        ) : submissions.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground">No community builds yet. Be the first to share!</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {paginatedSubmissions.map((submission, index) => {
                const displayImage = submission.images && submission.images.length > 0 
                  ? submission.images[0].image_url 
                  : submission.image_url;
                const imageCount = submission.images?.length || 1;
                // Calculate actual index in full list for image viewer
                const actualIndex = (currentPage - 1) * ITEMS_PER_PAGE + index;
                
                return (
                  <div key={submission.id}>
                    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                      <div 
                        className="aspect-video relative overflow-hidden bg-muted cursor-pointer group"
                        onClick={() => setSelectedImageIndex(actualIndex)}
                      >
                        <img
                          src={displayImage}
                          alt={submission.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                          <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity font-semibold">
                            Click to expand
                          </span>
                        </div>
                        {imageCount > 1 && (
                          <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-semibold">
                            {imageCount} images
                          </div>
                        )}
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-bold text-lg mb-2 line-clamp-1">{submission.title}</h3>
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {submission.description}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <User className="h-3 w-3" />
                          <span>by {submission.profiles?.username || 'Anonymous'}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-2">
                          {new Date(submission.created_at).toLocaleDateString()}
                        </div>
                      </CardContent>
                    </Card>
                    {(index + 1) % 8 === 0 && index !== paginatedSubmissions.length - 1 && (
                      <div className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4 mt-4">
                        <AdInFeed adSlot="YOUR_INFEED_SLOT" />
                      </div>
                    )}
                  </div>
                );
              })}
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
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, submissions.length)} of {submissions.length} builds
            </p>
          </>
        )}
      </main>

      <Dialog open={selectedImageIndex !== null} onOpenChange={() => setSelectedImageIndex(null)}>
        <DialogContent className="max-w-[90vw] max-h-[90vh] p-0 border-0 [&>button]:text-white [&>button]:hover:text-white [&>button]:hover:bg-white/20">
          <ImageViewer 
            submission={selectedImageIndex !== null ? submissions[selectedImageIndex] : null}
            onClose={() => setSelectedImageIndex(null)}
          />
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default CommunityBuilds;
