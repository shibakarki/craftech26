import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ArrowLeft, Download, Play, Heart, Share2, Calendar, ChevronLeft, ChevronRight, X, ThumbsUp, ThumbsDown, MoreHorizontal } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useFavorites } from '@/hooks/useFavorites';
import { toast } from '@/hooks/use-toast';
import CommentSystem from './CommentSystem';
import Navigation from './Navigation';
import { AdSidebar } from './ads';
import type { Tables } from '@/integrations/supabase/types';

type Build = Tables<'builds'>;

const BuildDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isFavorited, toggleFavorite } = useFavorites();
  const [build, setBuild] = useState<Build | null>(null);
  const [relatedBuilds, setRelatedBuilds] = useState<Build[]>([]);
  const [galleryImages, setGalleryImages] = useState<Array<{ id: string; image_url: string; display_order: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [showVideoDialog, setShowVideoDialog] = useState(false);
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
        .single();

      if (error) throw error;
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

  const handleDownload = (url: string) => {
    if (!url) return;
    window.open(url, '_blank');
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: "Link copied",
      description: "Build link copied to clipboard",
    });
  };

  const getYoutubeEmbedUrl = (url: string) => {
    const videoId = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/)?.[1];
    return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1` : null;
  };

  const getYoutubeThumbnail = (url: string) => {
    const videoId = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/)?.[1];
    return videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : null;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 py-8 pt-24">
          <div className="text-center py-16">
            <div className="text-muted-foreground">Loading build details...</div>
          </div>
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

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="pt-20 pb-8">
        <div className="max-w-[1800px] mx-auto px-4 lg:px-6">
          {/* Back Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/builds')}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>

          <div className="flex flex-col xl:flex-row gap-6">
            {/* Main Content - Left Side */}
            <div className="flex-1 min-w-0">
              {/* Video/Image Player */}
              <div 
                className="relative w-full aspect-video bg-black rounded-xl overflow-hidden cursor-pointer group"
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
                        <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-primary/90 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Play className="w-8 h-8 md:w-10 md:h-10 text-primary-foreground fill-primary-foreground ml-1" />
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-muted">
                    <div className="text-muted-foreground text-center">
                      <div className="text-6xl mb-4">🏗️</div>
                      <div>No image available</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Title & Actions Bar */}
              <div className="mt-3">
                <h1 className="text-xl md:text-2xl font-bold font-minecraft leading-tight">
                  {build.title}
                </h1>
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-3">
                  {/* Meta Info */}
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(build.created_at).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="rounded-full px-4"
                      onClick={() => toggleFavorite(build.id)}
                    >
                      <ThumbsUp className={`w-4 h-4 mr-2 ${isFavorited(build.id) ? 'fill-current' : ''}`} />
                      Like
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="rounded-full px-4"
                    >
                      <ThumbsDown className="w-4 h-4 mr-2" />
                      Dislike
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="rounded-full px-4"
                      onClick={handleShare}
                    >
                      <Share2 className="w-4 h-4 mr-2" />
                      Share
                    </Button>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="rounded-full"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Description Card */}
              <div className="mt-4 bg-muted/50 rounded-xl p-4">
                {/* Categories and Tags */}
                {(build.categories?.length || build.tags?.length) && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {build.categories?.map((category, index) => (
                      <Badge key={`cat-${index}`} variant="secondary" className="rounded-full">
                        {category}
                      </Badge>
                    ))}
                    {build.tags?.map((tag, index) => (
                      <Badge key={`tag-${index}`} variant="outline" className="rounded-full">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Description */}
                {build.description && (
                  <div>
                    <p className={`text-sm text-foreground/90 whitespace-pre-line ${!isDescriptionExpanded ? 'line-clamp-3' : ''}`}>
                      {build.description}
                    </p>
                    {build.description.length > 200 && (
                      <button
                        onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                        className="text-sm font-medium text-foreground mt-2 hover:underline"
                      >
                        {isDescriptionExpanded ? 'Show less' : '...more'}
                      </button>
                    )}
                  </div>
                )}

                {/* Download Buttons */}
                {(build.schematic_file_url || build.world_file_url) && (
                  <div className="mt-4 pt-4 border-t border-border/50">
                    <h3 className="text-sm font-semibold mb-3">Downloads</h3>
                    <div className="flex flex-wrap gap-2">
                      {build.schematic_file_url && (
                        <Button
                          size="sm"
                          className="rounded-full"
                          onClick={() => handleDownload(build.schematic_file_url!)}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Schematic (.litematic)
                        </Button>
                      )}
                      {build.world_file_url && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="rounded-full"
                          onClick={() => handleDownload(build.world_file_url!)}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          World File
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Gallery Section */}
              {galleryImages.length > 0 && (
                <div className="mt-4 bg-muted/50 rounded-xl p-4">
                  <h3 className="text-sm font-semibold mb-3">Gallery ({galleryImages.length} images)</h3>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                    {galleryImages.map((image, index) => (
                      <div
                        key={image.id}
                        className="aspect-video relative overflow-hidden rounded-lg cursor-pointer group bg-muted"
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
              <div className="mt-6">
                <CommentSystem buildId={build.id} />
              </div>
            </div>

            {/* Sidebar - Right Side */}
            <aside className="w-full xl:w-[400px] flex-shrink-0">
              {/* Ad Space */}
              <AdSidebar adSlot="YOUR_SIDEBAR_SLOT" />

              {/* Related Builds */}
              <div className="mt-4">
                <h3 className="text-base font-semibold mb-3">More Builds</h3>
                <div className="space-y-3">
                  {relatedBuilds.map((relatedBuild) => (
                    <Link
                      key={relatedBuild.id}
                      to={`/build/${relatedBuild.id}`}
                      className="flex gap-3 group"
                    >
                      <div className="w-40 flex-shrink-0 aspect-video bg-muted rounded-lg overflow-hidden">
                        {relatedBuild.thumbnail_url ? (
                          <img
                            src={relatedBuild.thumbnail_url}
                            alt={relatedBuild.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-2xl">
                            🏗️
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium line-clamp-2 group-hover:text-primary transition-colors">
                          {relatedBuild.title}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(relatedBuild.created_at).toLocaleDateString()}
                        </p>
                        {relatedBuild.categories?.[0] && (
                          <span className="text-xs text-muted-foreground">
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