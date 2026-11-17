import { DetailsSkeleton } from "@/components/Skeletons";
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ArrowLeft, Download, Play, Heart, Share2, Calendar, ChevronLeft, ChevronRight, X, Package } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useFavorites } from '@/hooks/useFavorites';
import { useAdmin } from '@/hooks/useAdmin';
import { toast } from '@/hooks/use-toast';
import CommentSystem from './CommentSystem';
import Navigation from './Navigation';
import { AdSidebar, AdGatedDownload } from './ads';
import MaterialList from './MaterialList';
import type { Tables } from '@/integrations/supabase/types';

type Build = Tables<'builds'>;

const BuildDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isFavorited, toggleFavorite } = useFavorites();
  const { isAdmin } = useAdmin();
  const [build, setBuild] = useState<Build | null>(null);
  const [relatedBuilds, setRelatedBuilds] = useState<Build[]>([]);
  const [galleryImages, setGalleryImages] = useState<Array<{ id: string; image_url: string; display_order: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [showVideoDialog, setShowVideoDialog] = useState(false);
  const [downloadGate, setDownloadGate] = useState<{ url: string; fileType: string } | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  useEffect(() => {
    if (id) {
      loadBuild();
    }
  }, [id]);

  const loadBuild = async () => {
    if (!id) return;

    try {
      const { data, error } = await supabase
        .from('builds')
        .select('*')
        .eq('id', id)
        .eq('is_public', true)
        .single();

      if (error) {
        // Build not found or not public — redirect to builds list
        navigate('/builds');
        return;
      }
      setBuild(data);

      // Fetch gallery images
      const { data: imagesData, error: imagesError } = await supabase
        .from('build_images')
        .select('*')
        .eq('build_id', id)
        .order('display_order', { ascending: true });

      if (imagesError) throw imagesError;
      if (imagesData) setGalleryImages(imagesData);

      // Fetch related builds (excluding current)
      const { data: relatedData } = await supabase
        .from('builds')
        .select('*')
        .eq('is_public', true)
        .neq('id', id)
        .limit(8);
      
      if (relatedData) setRelatedBuilds(relatedData);
    } catch (error) {
      console.error('Error loading build:', error);
      toast({
        title: "Error",
        description: "Failed to load build details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (url: string, fileType: string) => {
    if (!url) return;
    // Track the download
    try {
      await supabase.from('build_downloads').insert({
        build_id: id!,
        file_type: fileType,
        user_id: null,
      });
    } catch (err) {
      console.error('Failed to track download:', err);
    }
    window.open(url, '_blank');
  };

  // Downloads are ad-gated: worlds 2 ads / 20s, schematics 1 ad / 10s.
  const startDownload = (url: string, fileType: string) => {
    if (!url) return;
    setDownloadGate({ url, fileType });
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: "Link copied",
      description: "Build link copied to clipboard",
    });
  };

  const getYoutubeEmbedUrl = (url: string) => {
    try {
      const parsed = new URL(url);
      const videoId =
        parsed.hostname === 'youtu.be'
          ? parsed.pathname.split('/').filter(Boolean)[0] ?? null
          : parsed.searchParams.get('v') || parsed.pathname.match(/\/embed\/([^/?]+)/)?.[1] || null;
      return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1` : null;
    } catch {
      return null;
    }
  };

  const getYoutubeThumbnail = (url: string) => {
    try {
      const parsed = new URL(url);
      const videoId =
        parsed.hostname === 'youtu.be'
          ? parsed.pathname.split('/').filter(Boolean)[0] ?? null
          : parsed.searchParams.get('v') || parsed.pathname.match(/\/embed\/([^/?]+)/)?.[1] || null;
      return videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : null;
    } catch {
      return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 py-8 pt-24">
          <DetailsSkeleton />
        </div>
      </div>
    );
  }

  if (!build) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 py-8 pt-24 text-center">
          <h2 className="text-2xl font-bold mb-4">Build Not Found</h2>
          <p className="text-muted-foreground mb-6">
            The build you're looking for doesn't exist or has been removed.
          </p>
          <Button onClick={() => navigate('/')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Button>
        </div>
      </div>
    );
  }

  const displayImage = build.youtube_link ? getYoutubeThumbnail(build.youtube_link) || build.thumbnail_url : build.thumbnail_url;

  const canonicalUrl = `https://craftech26.lovable.app/build/${build.id}`;
  const plainDescription = (build.description || '')
    .replace(/\s+/g, ' ')
    .trim();
  const metaDescription = (
    plainDescription ||
    `${build.title} — a Minecraft build with${build.has_schematic ? ' a downloadable schematic,' : ''} a full material list and a 3D in-browser preview.`
  ).slice(0, 155);
  const pageTitle = `${build.title} — Minecraft Build, Schematic & Material List`.slice(0, 60);

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={metaDescription} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={canonicalUrl} />
        {displayImage && <meta property="og:image" content={displayImage} />}
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: build.title,
          description: metaDescription,
          url: canonicalUrl,
          ...(displayImage ? { image: displayImage } : {}),
          dateModified: build.updated_at,
          datePublished: build.created_at,
          genre: build.categories || undefined,
          keywords: (build.tags || []).join(', ') || undefined,
          author: { '@type': 'Organization', name: build.channel_name || 'Craft & Build' },
          isAccessibleForFree: true,
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://craftech26.lovable.app/' },
            { '@type': 'ListItem', position: 2, name: 'Builds', item: 'https://craftech26.lovable.app/builds' },
            { '@type': 'ListItem', position: 3, name: build.title, item: canonicalUrl },
          ],
        })}</script>
      </Helmet>
      <Navigation />
      
      <main className="pt-16 sm:pt-20 pb-6 sm:pb-8">
        <div className="max-w-[2400px] mx-auto px-3 sm:px-4 lg:px-6 2xl:px-8">
          {/* Back Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/builds')}
            className="mb-3 sm:mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>

          <div className="flex flex-col xl:flex-row gap-4 sm:gap-6 2xl:gap-8">
            {/* Main Content - Left Side */}
            <div className="flex-1 min-w-0">
              {/* Video/Image Player */}
              <div 
                className="relative w-full aspect-video bg-black rounded-lg sm:rounded-xl overflow-hidden cursor-pointer group"
                onClick={() => build.youtube_link && setShowVideoDialog(true)}
              >
                {displayImage ? (
                  <>
                    <img
                      src={displayImage}
                      alt={build.title}
                      className="w-full h-full object-cover"
                    />
                    {build.youtube_link && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/50 transition-colors">
                        <div className="w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-full bg-primary/90 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Play className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-primary-foreground fill-primary-foreground ml-0.5 sm:ml-1" />
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-muted">
                    <div className="text-muted-foreground text-center">
                      <div className="text-4xl sm:text-6xl mb-2 sm:mb-4">🏗️</div>
                      <div className="text-sm sm:text-base">No image available</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Title & Actions Bar */}
              <div className="mt-2 sm:mt-3">
                <h1 className="text-lg sm:text-xl md:text-2xl 2xl:text-3xl font-bold font-minecraft leading-tight">
                  {build.title}
                </h1>
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 mt-2 sm:mt-3">
                  {/* Meta Info */}
                  <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-muted-foreground">
                    {(build as any).channel_name && (
                      <>
                        <span className="font-medium text-foreground/80">By {(build as any).channel_name}</span>
                        <span>·</span>
                      </>
                    )}
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      {new Date(build.created_at).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="rounded-full px-3 sm:px-4 text-xs sm:text-sm h-8 sm:h-9"
                      onClick={() => toggleFavorite(build.id)}
                    >
                      <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 xs:mr-1.5 sm:mr-2 transition-colors ${isFavorited(build.id) ? 'fill-red-500 text-red-500' : ''}`} />
                      <span className="hidden xs:inline">{isFavorited(build.id) ? 'Favorited' : 'Favorite'}</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="rounded-full px-3 sm:px-4 text-xs sm:text-sm h-8 sm:h-9"
                      onClick={handleShare}
                    >
                      <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 xs:mr-1.5 sm:mr-2" />
                      <span className="hidden xs:inline">Share</span>
                    </Button>
                  </div>
                </div>
              </div>

              {/* Description Card */}
              <div className="mt-3 sm:mt-4 bg-muted/50 rounded-lg sm:rounded-xl p-3 sm:p-4">
                {/* Categories */}
                {build.categories?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-2">
                    {build.categories.map((category, index) => (
                      <Badge key={`cat-${index}`} variant="secondary" className="rounded-full text-xs">
                        {category}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Tags - Single Line with Overflow */}
                {build.tags?.length > 0 && (
                  <div className="flex gap-1.5 sm:gap-2 mb-3 overflow-hidden">
                    <div className="flex gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar whitespace-nowrap pb-1">
                      {build.tags.map((tag, index) => (
                        <Badge key={`tag-${index}`} variant="outline" className="rounded-full text-xs flex-shrink-0">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Description */}
                {build.description && (
                  <div>
                    <p className={`text-xs sm:text-sm text-foreground/90 whitespace-pre-line ${!isDescriptionExpanded ? 'line-clamp-3' : ''}`}>
                      {build.description}
                    </p>
                    {build.description.length > 200 && (
                      <button
                        onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                        className="text-xs sm:text-sm font-medium text-foreground mt-2 hover:underline"
                      >
                        {isDescriptionExpanded ? 'Show less' : '...more'}
                      </button>
                    )}
                  </div>
                )}

              {/* Download Buttons */}
                {(build.schematic_file_url || build.world_file_url) && (
                  <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-border/50">
                    <h3 className="text-xs sm:text-sm font-semibold mb-2 sm:mb-3">Downloads</h3>
                    <div className="flex flex-col xs:flex-row flex-wrap gap-2">
                      {build.schematic_file_url && (
                        <Button
                          size="sm"
                          className="rounded-full text-xs sm:text-sm h-8 sm:h-9"
                          onClick={() => startDownload(build.schematic_file_url!, 'schematic')}
                        >
                          <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                          Schematic (.litematic)
                        </Button>
                      )}
                      {build.world_file_url && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="rounded-full text-xs sm:text-sm h-8 sm:h-9"
                          onClick={() => startDownload(build.world_file_url!, 'world')}
                        >
                          <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                          World File
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Required Materials Section */}
              {build.schematic_file_url && (
                <div className="mt-3 sm:mt-4">
                  <MaterialList 
                    schematicUrl={build.schematic_file_url} 
                    buildTitle={build.title}
                    buildId={id}
                  />
                </div>
              )}

              {/* Admin-only: jump to dedicated material list editor */}
              {isAdmin && (
                <div className="mt-3 sm:mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => navigate(`/admin/materials/${id}`)}
                  >
                    <Package className="h-3.5 w-3.5" />
                    Edit Material List
                  </Button>
                </div>
              )}


              {/* Gallery Section */}
              {galleryImages.length > 0 && (
                <div className="mt-3 sm:mt-4 bg-muted/50 rounded-lg sm:rounded-xl p-3 sm:p-4">
                  <h3 className="text-xs sm:text-sm font-semibold mb-2 sm:mb-3">Gallery ({galleryImages.length} images)</h3>
                  <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-4 2xl:grid-cols-6 gap-1.5 sm:gap-2">
                    {galleryImages.map((image, index) => (
                      <div
                        key={image.id}
                        className="aspect-video relative overflow-hidden rounded-md sm:rounded-lg cursor-pointer group bg-muted"
                        onClick={() => setSelectedImageIndex(index)}
                      >
                        <img
                          src={image.image_url}
                          alt={`Gallery image ${index + 1}`}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Comments Section */}
              <div className="mt-4 sm:mt-6">
                <CommentSystem buildId={build.id} />
              </div>
            </div>

            {/* Sidebar - Right Side */}
            <aside className="w-full xl:w-[350px] 2xl:w-[420px] flex-shrink-0">
              {/* Ad Space */}
              <AdSidebar />

              {/* Related Builds */}
              <div className="mt-3 sm:mt-4">
                <h3 className="text-sm sm:text-base font-semibold mb-2 sm:mb-3">More Builds</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2 sm:gap-3">
                  {relatedBuilds.map((relatedBuild) => (
                    <Link
                      key={relatedBuild.id}
                      to={`/build/${relatedBuild.id}`}
                      className="flex gap-2 sm:gap-3 group"
                    >
                      <div className="w-28 sm:w-36 xl:w-40 flex-shrink-0 aspect-video bg-muted rounded-md sm:rounded-lg overflow-hidden">
                        {relatedBuild.thumbnail_url ? (
                          <img
                            src={relatedBuild.thumbnail_url}
                            alt={relatedBuild.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xl sm:text-2xl">
                            🏗️
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 py-0.5">
                        <h4 className="text-xs sm:text-sm font-medium line-clamp-2 group-hover:text-primary transition-colors">
                          {relatedBuild.title}
                        </h4>
                        <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1">
                          {new Date(relatedBuild.created_at).toLocaleDateString()}
                        </p>
                        {relatedBuild.categories?.[0] && (
                          <span className="text-[10px] sm:text-xs text-muted-foreground">
                            {relatedBuild.categories[0]}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Ad-gated download */}
      <AdGatedDownload
        open={!!downloadGate}
        onOpenChange={(o) => { if (!o) setDownloadGate(null); }}
        ads={downloadGate?.fileType === 'world' ? 2 : 1}
        seconds={downloadGate?.fileType === 'world' ? 20 : 10}
        title={downloadGate?.fileType === 'world' ? 'Preparing your world download' : 'Preparing your schematic download'}
        onDownload={() => downloadGate && handleDownload(downloadGate.url, downloadGate.fileType)}
      />

      {/* YouTube Video Dialog */}
      {build.youtube_link && (
        <Dialog open={showVideoDialog} onOpenChange={setShowVideoDialog}>
          <DialogContent className="max-w-5xl p-0 bg-black border-0">
            <div className="sr-only">
              <h2>{build.title} - Video Tutorial</h2>
            </div>
            <div className="aspect-video w-full">
              <iframe
                width="100%"
                height="100%"
                src={showVideoDialog ? getYoutubeEmbedUrl(build.youtube_link) || '' : ''}
                title={build.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Gallery Lightbox */}
      {selectedImageIndex !== null && galleryImages[selectedImageIndex] && (
        <Dialog open={selectedImageIndex !== null} onOpenChange={() => setSelectedImageIndex(null)}>
          <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 bg-black/95 border-0">
            <div className="relative w-full h-full flex items-center justify-center">
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-4 right-4 z-50 text-white hover:bg-white/10"
                onClick={() => setSelectedImageIndex(null)}
              >
                <X className="h-6 w-6" />
              </Button>

              {selectedImageIndex > 0 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-50 text-white hover:bg-white/10 h-12 w-12"
                  onClick={() => setSelectedImageIndex(selectedImageIndex - 1)}
                >
                  <ChevronLeft className="h-8 w-8" />
                </Button>
              )}

              {selectedImageIndex < galleryImages.length - 1 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-50 text-white hover:bg-white/10 h-12 w-12"
                  onClick={() => setSelectedImageIndex(selectedImageIndex + 1)}
                >
                  <ChevronRight className="h-8 w-8" />
                </Button>
              )}

              <img
                src={galleryImages[selectedImageIndex].image_url}
                alt={`Gallery image ${selectedImageIndex + 1}`}
                className="max-w-full max-h-[90vh] object-contain"
              />

              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-white px-3 py-1 rounded-full text-sm">
                {selectedImageIndex + 1} / {galleryImages.length}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default BuildDetails;