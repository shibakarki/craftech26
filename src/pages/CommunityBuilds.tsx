import { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { supabase } from '@/integrations/supabase/client';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  User, ChevronLeft, ChevronRight, Search, Plus, X,
  MessageCircle, Trophy, ShieldCheck,
} from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import ImageViewer from '@/components/SubmissionImageViewer';
import { AdBanner, AdInFeed } from '@/components/ads';
import LikeButton from '@/components/community/LikeButton';
import CommunitySubmissionForm from '@/components/CommunitySubmissionForm';
import { useAuth } from '@/hooks/useAuth';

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
  like_count?: number;
  comment_count?: number;
}

const ITEMS_PER_PAGE = 16; // 4 cols × 4 rows
type SortOption = 'newest' | 'oldest' | 'most_liked' | 'most_commented';

const CommunityBuilds = () => {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchAllSubmissions();
  }, []);

  const fetchAllSubmissions = async () => {
    setLoading(true);
    try {
      const { data: submissionsData, error: submissionsError } = await supabase
        .from('community_submissions_public')
        .select('*')
        .order('created_at', { ascending: false });

      if (submissionsError) throw submissionsError;

      if (submissionsData && submissionsData.length > 0) {
        const submissionIds = submissionsData.map(s => s.id);

        const [imagesResp, statsResp] = await Promise.all([
          supabase
            .from('community_submission_images')
            .select('id, submission_id, image_url, display_order')
            .in('submission_id', submissionIds)
            .order('display_order', { ascending: true }),
          supabase
            .from('community_submission_stats')
            .select('submission_id, like_count, comment_count')
            .in('submission_id', submissionIds),
        ]);

        const imagesMap = new Map<string, SubmissionImage[]>();
        imagesResp.data?.forEach(img => {
          if (!imagesMap.has(img.submission_id)) {
            imagesMap.set(img.submission_id, []);
          }
          imagesMap.get(img.submission_id)?.push({
            id: img.id,
            image_url: img.image_url,
            display_order: img.display_order
          });
        });

        const statsMap = new Map<string, { like_count: number; comment_count: number }>();
        statsResp.data?.forEach((s: any) => {
          statsMap.set(s.submission_id, {
            like_count: s.like_count ?? 0,
            comment_count: s.comment_count ?? 0,
          });
        });

        const enrichedData: Submission[] = submissionsData.map(submission => ({
          ...submission,
          profiles: { username: submission.username || 'Anonymous' },
          images: imagesMap.get(submission.id) || [],
          like_count: statsMap.get(submission.id)?.like_count ?? 0,
          comment_count: statsMap.get(submission.id)?.comment_count ?? 0,
        }));

        setSubmissions(enrichedData);
      } else {
        setSubmissions([]);
      }
    } catch (error) {
      console.error('Error fetching submissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = submissions;
    if (q) {
      list = list.filter((s) =>
        s.title.toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q) ||
        (s.profiles?.username || '').toLowerCase().includes(q)
      );
    }
    const sorted = [...list];
    switch (sort) {
      case 'oldest':
        sorted.sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
        break;
      case 'most_liked':
        sorted.sort((a, b) => (b.like_count ?? 0) - (a.like_count ?? 0));
        break;
      case 'most_commented':
        sorted.sort((a, b) => (b.comment_count ?? 0) - (a.comment_count ?? 0));
        break;
      case 'newest':
      default:
        sorted.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    }
    return sorted;
  }, [submissions, query, sort]);

  useEffect(() => { setCurrentPage(1); }, [query, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredSorted.length / ITEMS_PER_PAGE));
  const paginatedSubmissions = filteredSorted.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const topCreators = useMemo(() => {
    const map = new Map<string, number>();
    submissions.forEach((s) => {
      const name = s.profiles?.username || 'Anonymous';
      map.set(name, (map.get(name) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [submissions]);

  const featured = useMemo(() => {
    return [...submissions]
      .sort((a, b) => (b.like_count ?? 0) - (a.like_count ?? 0))
      .slice(0, 3);
  }, [submissions]);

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
        <link rel="canonical" href="https://craftech26.lovable.app/community-builds" />
        <meta property="og:title" content="Community Minecraft Builds — Craft & Build" />
        <meta property="og:description" content="Showcase submissions from Minecraft creators around the world." />
        <meta property="og:url" content="https://craftech26.lovable.app/community-builds" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": "Community Minecraft Builds",
          "url": "https://craftech26.lovable.app/community-builds"
        })}</script>
      </Helmet>
      <Navigation />
      
      <main className="container mx-auto px-4 py-16">
        <div className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-bold font-minecraft text-primary mb-3">
            COMMUNITY BUILD IDEAS
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            Browse all the amazing builds shared by our community members
          </p>
        </div>

        <AdBanner adSlot="YOUR_BANNER_SLOT" />

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          {/* MAIN COLUMN */}
          <section>
            {/* Toolbar */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search title, creator, or description"
                  className="pl-9 rounded-full"
                />
              </div>
              <div className="flex items-center gap-2">
                <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
                  <SelectTrigger className="w-[170px] rounded-full">
                    <SelectValue placeholder="Sort" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest</SelectItem>
                    <SelectItem value="oldest">Oldest</SelectItem>
                    <SelectItem value="most_liked">Most liked</SelectItem>
                    <SelectItem value="most_commented">Most discussed</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant={showForm ? 'secondary' : 'default'}
                  className="rounded-full lg:hidden"
                  onClick={() => setShowForm((v) => !v)}
                >
                  {showForm ? <X className="mr-1.5 h-4 w-4" /> : <Plus className="mr-1.5 h-4 w-4" />}
                  {showForm ? 'Close' : 'Share build'}
                </Button>
              </div>
            </div>

            {/* Inline expandable submit form */}
            {showForm && (
              <div className="mb-6">
                <CommunitySubmissionForm
                  onSubmissionSuccess={() => {
                    setShowForm(false);
                    fetchAllSubmissions();
                  }}
                />
              </div>
            )}

            {loading ? (
              <div className="py-20 text-center text-muted-foreground">Loading builds…</div>
            ) : filteredSorted.length === 0 ? (
              <div className="py-20 text-center text-muted-foreground">
                {submissions.length === 0
                  ? 'No community builds yet. Be the first to share!'
                  : 'No builds match your search.'}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {paginatedSubmissions.map((submission, index) => {
                const displayImage = submission.images && submission.images.length > 0 
                  ? submission.images[0].image_url 
                  : submission.image_url;
                const imageCount = submission.images?.length || 1;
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
                          loading="lazy"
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
                        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                          <div className="flex items-center gap-2 min-w-0">
                            <User className="h-3 w-3 shrink-0" />
                            <span className="truncate">by {submission.profiles?.username || 'Anonymous'}</span>
                          </div>
                          <span className="shrink-0">
                            {new Date(submission.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t pt-2">
                          <LikeButton submissionId={submission.id} initialCount={submission.like_count ?? 0} />
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
                            onClick={() => setSelectedImageIndex(actualIndex)}
                          >
                            <MessageCircle className="h-4 w-4" />
                            <span className="tabular-nums">{submission.comment_count ?? 0}</span>
                          </button>
                        </div>
                      </CardContent>
                    </Card>
                    {(index + 1) % 8 === 0 && index !== paginatedSubmissions.length - 1 && (
                      <div className="col-span-1 sm:col-span-2 xl:col-span-3 mt-4">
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
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filteredSorted.length)} of {filteredSorted.length} builds
                </p>
              </>
            )}
          </section>

          {/* SIDEBAR */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            {/* Submit CTA */}
            <Card>
              <CardContent className="p-5 space-y-3">
                <h3 className="text-base font-semibold">Share your build</h3>
                <p className="text-sm text-muted-foreground">
                  Show off your Minecraft creations. Up to 5 screenshots per submission.
                </p>
                {user ? (
                  <Button
                    className="w-full rounded-full"
                    variant={showForm ? 'secondary' : 'default'}
                    onClick={() => {
                      setShowForm((v) => !v);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    {showForm ? <X className="mr-1.5 h-4 w-4" /> : <Plus className="mr-1.5 h-4 w-4" />}
                    {showForm ? 'Close form' : 'Share a build'}
                  </Button>
                ) : (
                  <Button asChild className="w-full rounded-full">
                    <a href="/auth">Sign in to share</a>
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Featured this week */}
            {featured.length > 0 && (
              <Card>
                <CardContent className="p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-primary" />
                    <h3 className="text-base font-semibold">Featured builds</h3>
                  </div>
                  <ul className="space-y-3">
                    {featured.map((f) => {
                      const idx = filteredSorted.findIndex((x) => x.id === f.id);
                      const img = f.images && f.images.length > 0 ? f.images[0].image_url : f.image_url;
                      return (
                        <li key={f.id}>
                          <button
                            type="button"
                            className="flex w-full items-center gap-3 rounded-lg p-1 text-left hover:bg-muted/60"
                            onClick={() => {
                              if (idx >= 0) {
                                const page = Math.floor(idx / ITEMS_PER_PAGE) + 1;
                                setCurrentPage(page);
                                setSelectedImageIndex(idx);
                              }
                            }}
                          >
                            <img
                              src={img}
                              alt={f.title}
                              className="h-12 w-16 shrink-0 rounded object-cover"
                              loading="lazy"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">{f.title}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {f.like_count ?? 0} likes · @{f.profiles?.username || 'Anonymous'}
                              </p>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Top creators */}
            {topCreators.length > 0 && (
              <Card>
                <CardContent className="p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    <h3 className="text-base font-semibold">Top contributors</h3>
                  </div>
                  <ul className="space-y-2">
                    {topCreators.map(([name, count], i) => (
                      <li key={name} className="flex items-center gap-3">
                        <span className="w-4 text-xs font-semibold text-muted-foreground">{i + 1}</span>
                        <Avatar className="h-7 w-7">
                          <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <span className="flex-1 truncate text-sm">@{name}</span>
                        <span className="text-xs text-muted-foreground">
                          {count} {count === 1 ? 'build' : 'builds'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Guidelines */}
            <Card>
              <CardContent className="p-5">
                <div className="mb-2 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <h3 className="text-base font-semibold">Community guidelines</h3>
                </div>
                <ul className="space-y-1.5 text-sm text-muted-foreground">
                  <li>· Share your own builds or credit the original creator.</li>
                  <li>· Keep screenshots family-friendly.</li>
                  <li>· Be kind in comments — no harassment or spam.</li>
                  <li>· Submissions are reviewed before appearing publicly.</li>
                </ul>
              </CardContent>
            </Card>
          </aside>
        </div>
      </main>

      <Dialog open={selectedImageIndex !== null} onOpenChange={() => setSelectedImageIndex(null)}>
        <DialogContent className="max-w-[95vw] md:max-w-[1100px] max-h-[92vh] p-0 border-0 overflow-hidden [&>button]:z-20 [&>button]:text-white [&>button]:hover:text-white [&>button]:hover:bg-white/20">
          <ImageViewer
            submission={selectedImageIndex !== null ? filteredSorted[selectedImageIndex] : null}
            onClose={() => setSelectedImageIndex(null)}
          />
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default CommunityBuilds;
