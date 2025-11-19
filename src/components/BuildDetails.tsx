import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ArrowLeft, Download, Play, Heart, Share2, Eye, Calendar, User, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useFavorites } from '@/hooks/useFavorites';
import { toast } from '@/hooks/use-toast';
import CommentSystem from './CommentSystem';
import Navigation from './Navigation';
import type { Tables } from '@/integrations/supabase/types';

type Build = Tables<'builds'>;

const BuildDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isFavorited, toggleFavorite } = useFavorites();
  const [build, setBuild] = useState<Build | null>(null);
  const [galleryImages, setGalleryImages] = useState<Array<{ id: string; image_url: string; display_order: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [showVideoDialog, setShowVideoDialog] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);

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

  const handleDownload = (url: string, filename: string) => {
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
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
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
        <div className="container mx-auto px-4 py-8 pt-24">
          <Card>
            <CardContent className="p-16 text-center">
              <h2 className="text-2xl font-bold mb-4">Build Not Found</h2>
              <p className="text-muted-foreground mb-6">
                The build you're looking for doesn't exist or has been removed.
              </p>
              <Button onClick={() => navigate('/')}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 py-8 pt-24">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => navigate('/builds')}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Builds
        </Button>

        {/* Build Header */}
        <Card className="mb-8 block-shadow border-0">
          <div className="relative bg-muted">
            {build.thumbnail_url ? (
              <div 
                className="relative h-96 flex items-center justify-center group cursor-pointer"
                onClick={() => build.youtube_link && setShowVideoDialog(true)}
              >
                <img
                  src={build.thumbnail_url}
                  alt={build.title}
                  className="w-full h-96 object-contain"
                />
                
                {/* Play Button Overlay - only show if youtube link exists */}
                {build.youtube_link && (
                  <>
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="w-20 h-20 rounded-full bg-primary/90 backdrop-blur-sm flex items-center justify-center border-4 border-primary-foreground/20 group-hover:scale-110 transition-transform duration-300">
                        <Play className="w-10 h-10 text-primary-foreground fill-primary-foreground ml-1" />
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="w-full h-96 bg-muted flex items-center justify-center">
                <div className="text-muted-foreground text-center">
                  <div className="text-6xl mb-4">🏗️</div>
                  <div>No image available</div>
                </div>
              </div>
            )}
            
            {/* Action Buttons Overlay */}
            <div className="absolute top-4 right-4 flex gap-2">
              <Button
                variant="outline"
                size="icon"
                className="bg-background/90 backdrop-blur-sm hover:bg-background border-2"
                onClick={() => toggleFavorite(build.id)}
              >
                <Heart className={`h-4 w-4 ${isFavorited(build.id) ? 'fill-red-500 text-red-500' : ''}`} />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="bg-background/90 backdrop-blur-sm hover:bg-background border-2"
                onClick={handleShare}
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Gallery Section */}
          {galleryImages.length > 0 && (
            <div className="px-8 py-6 border-t">
              <h3 className="text-lg font-semibold mb-4">Build Gallery ({galleryImages.length} images)</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {galleryImages.map((image, index) => (
                  <div
                    key={image.id}
                    className="aspect-square relative overflow-hidden rounded-lg cursor-pointer group bg-muted"
                    onClick={() => setSelectedImageIndex(index)}
                  >
                    <img
                      src={image.image_url}
                      alt={`Gallery image ${index + 1}`}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <Eye className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <CardContent className="p-8">
            <div className="space-y-6">
              <div>
                <h1 className="text-4xl font-bold font-minecraft mb-4">{build.title}</h1>
                
                {build.description && (
                  <p className="text-lg text-muted-foreground leading-relaxed whitespace-pre-line">
                    {build.description}
                  </p>
                )}
              </div>

              {/* Categories and Tags */}
              {(build.categories?.length || build.tags?.length) && (
                <div className="space-y-3">
                  {build.categories && build.categories.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-medium text-muted-foreground">Categories</h3>
                      <div className="flex flex-wrap gap-2">
                        {build.categories.map((category, index) => (
                          <Badge key={index} variant="secondary">
                            {category}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {build.tags && build.tags.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-medium text-muted-foreground">Tags</h3>
                      <div className="flex flex-wrap gap-2">
                        {build.tags.map((tag, index) => (
                          <Badge key={index} variant="outline">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <Separator />

              {/* Build Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <div className="text-sm text-muted-foreground">Created</div>
                    <div className="font-medium">
                      {new Date(build.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <div className="text-sm text-muted-foreground">Builder</div>
                    <div className="font-medium">
                      Anonymous
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Eye className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <div className="text-sm text-muted-foreground">Views</div>
                    <div className="font-medium">Coming Soon</div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Download Actions - Only show if build has downloadable files */}
              {(build.schematic_file_url || build.world_file_url || build.youtube_link) && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Download Files</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {build.schematic_file_url && (
                      <Button
                        className="h-auto p-4 flex-col items-start space-y-2"
                        onClick={() => handleDownload(build.schematic_file_url!, `${build.title}.litematic`)}
                      >
                        <div className="flex items-center gap-2 w-full">
                          <Download className="h-5 w-5" />
                          <span className="font-medium">Schematic File</span>
                        </div>
                        <span className="text-xs text-primary-foreground/80">
                          Download .litematic file for Litematica mod
                        </span>
                      </Button>
                    )}

                    {build.world_file_url && (
                      <Button
                        variant="secondary"
                        className="h-auto p-4 flex-col items-start space-y-2"
                        onClick={() => handleDownload(build.world_file_url!, `${build.title}_world.zip`)}
                      >
                        <div className="flex items-center gap-2 w-full">
                          <Download className="h-5 w-5" />
                          <span className="font-medium">World File</span>
                        </div>
                        <span className="text-xs text-secondary-foreground/80">
                          Download complete world save
                        </span>
                      </Button>
                    )}

                    {build.youtube_link && (
                      <Button
                        variant="outline"
                        className="h-auto p-4 flex-col items-start space-y-2"
                        onClick={() => setShowVideoDialog(true)}
                      >
                        <div className="flex items-center gap-2 w-full">
                          <Play className="h-5 w-5" />
                          <span className="font-medium">Video Tutorial</span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          Watch step-by-step build guide
                        </span>
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Showcase Build Notice - Only show if no downloadable files */}
              {!build.schematic_file_url && !build.world_file_url && !build.youtube_link && (
                <div className="text-center py-6 bg-muted/30 rounded-lg border border-border/50">
                  <div className="text-lg font-medium text-muted-foreground mb-2">
                    🏗️ Community Showcase
                  </div>
                  <p className="text-sm text-muted-foreground">
                    This is a showcase build submitted by a community member for inspiration.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Comments Section */}
        <CommentSystem buildId={build.id} />
      </div>

      {/* YouTube Video Dialog */}
      {build.youtube_link && (
        <Dialog open={showVideoDialog} onOpenChange={setShowVideoDialog}>
          <DialogContent className="max-w-4xl p-0">
            <div className="sr-only">
              <h2>{build.title} - Video Tutorial</h2>
            </div>
            <div className="aspect-video w-full">
              <iframe
                width="100%"
                height="100%"
                src={getYoutubeEmbedUrl(build.youtube_link) || ''}
                title={build.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="rounded-lg"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Gallery Lightbox */}
      {selectedImageIndex !== null && galleryImages[selectedImageIndex] && (
        <Dialog open={selectedImageIndex !== null} onOpenChange={() => setSelectedImageIndex(null)}>
          <DialogContent className="max-w-[95vw] max-h-[95vh] p-0">
            <div className="relative w-full h-full flex items-center justify-center bg-black/95">
              {/* Close button */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-4 right-4 z-50 text-white hover:bg-white/10"
                onClick={() => setSelectedImageIndex(null)}
              >
                <X className="h-6 w-6" />
              </Button>

              {/* Previous button */}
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

              {/* Next button */}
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

              {/* Image */}
              <img
                src={galleryImages[selectedImageIndex].image_url}
                alt={`Gallery image ${selectedImageIndex + 1}`}
                className="max-w-full max-h-[90vh] object-contain"
              />

              {/* Image counter */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 text-white px-4 py-2 rounded-full text-sm">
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