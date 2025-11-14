import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Download, Play, MessageCircle, Heart, Share2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFavorites } from '@/hooks/useFavorites';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

interface Build {
  id: string;
  title: string;
  description: string;
  thumbnail_url?: string;
  world_file_url?: string;
  schematic_file_url?: string;
  youtube_link?: string;
  categories: string[];
  tags: string[];
  created_at: string;
}

interface BuildCardProps {
  build: Build;
  onOpenComments?: (buildId: string) => void;
}

const BuildCard = ({ build, onOpenComments }: BuildCardProps) => {
  const navigate = useNavigate();
  const { favorites, toggleFavorite } = useFavorites();
  const { toast } = useToast();
  const [showVideoDialog, setShowVideoDialog] = useState(false);
  
  const isFavorite = favorites.includes(build.id);

  const handleDownload = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCardClick = (e: React.MouseEvent) => {
    // Don't navigate if clicking on buttons or interactive elements
    if ((e.target as HTMLElement).closest('button, [role="button"], a')) {
      return;
    }
    navigate(`/build/${build.id}`);
  };

  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(build.id);
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/build/${build.id}`;
    navigator.clipboard.writeText(url);
    toast({
      title: "Link copied!",
      description: "Build link copied to clipboard",
    });
  };

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (build.youtube_link) {
      setShowVideoDialog(true);
    }
  };

  const getYoutubeEmbedUrl = (url: string) => {
    const videoId = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/)?.[1];
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  };

  return (
    <>
      <div 
        className="bg-card rounded-lg shadow-2xl overflow-hidden w-full transition-all duration-300 hover:shadow-3xl border-4 border-border hover:border-primary cursor-pointer"
        onClick={handleCardClick}
      >
        {/* Thumbnail Section */}
        <div className="relative h-64 overflow-hidden group">
          {build.thumbnail_url ? (
            <img
              src={build.thumbnail_url}
              alt={build.title}
              className="w-full h-full object-cover transition-all duration-500 sm:group-hover:scale-105 sm:group-hover:brightness-110"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-muted via-muted-foreground/20 to-muted relative transition-all duration-500 sm:group-hover:scale-105">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-24 h-24 rounded-lg bg-card/60 backdrop-blur-sm flex items-center justify-center border-2 border-primary/40">
                  <Play className="w-12 h-12 text-primary/70 fill-primary/70" />
                </div>
              </div>
            </div>
          )}

          {/* Dark Overlay on Hover */}
          <div className="hidden sm:block absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

          {/* Play Button on Hover */}
          {build.youtube_link && (
            <button
              onClick={handlePlayClick}
              className="hidden sm:flex absolute inset-0 items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 z-10"
            >
              <div className="bg-accent rounded-full p-6 transform scale-75 group-hover:scale-100 transition-all duration-300 shadow-2xl border-4 border-primary">
                <Play className="w-12 h-12 text-accent-foreground fill-accent-foreground" />
              </div>
            </button>
          )}

          {/* Top Badges */}
          {build.categories.length > 0 && (
            <div className="absolute top-3 left-3 flex gap-2 z-10">
              {build.categories.slice(0, 2).map((category, idx) => (
                <div
                  key={category}
                  className={`px-2.5 py-1 rounded text-primary-foreground text-xs font-bold shadow-lg border-2 ${
                    idx === 0 
                      ? 'bg-primary border-accent' 
                      : 'bg-accent border-primary'
                  }`}
                >
                  {category.toUpperCase()}
                </div>
              ))}
            </div>
          )}

          {/* Quick Action Buttons */}
          <div className="absolute bottom-3 right-3 flex gap-2 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-300 z-10">
            <button
              onClick={handleFavorite}
              className={`p-2.5 rounded-full transition-all duration-300 transform active:scale-95 sm:hover:scale-110 backdrop-blur-md border-2 ${
                isFavorite 
                  ? 'bg-accent text-accent-foreground border-accent' 
                  : 'bg-card/80 text-foreground border-border'
              }`}
              aria-label="Add to favorites"
            >
              <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            <button
              onClick={handleShare}
              className="p-2.5 rounded-full bg-card/80 text-foreground backdrop-blur-md transition-all duration-300 transform active:scale-95 sm:hover:scale-110 border-2 border-border hover:border-accent"
              aria-label="Share"
            >
              <Share2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-4 sm:p-6">
          {/* Title */}
          <div className="mb-3">
            <h3 className="text-xl sm:text-2xl font-extrabold text-foreground mb-2 leading-tight sm:hover:text-primary transition-colors">
              {build.title}
            </h3>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground flex-wrap">
              <span>{new Date(build.created_at).toLocaleDateString()}</span>
            </div>
          </div>

          {/* Description */}
          {build.description && (
            <p className="text-muted-foreground text-sm sm:text-base leading-relaxed line-clamp-2 sm:hover:text-foreground transition-colors mb-4">
              {build.description}
            </p>
          )}

          {/* Feature Tags */}
          {build.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {build.tags.slice(0, 3).map((tag, idx) => (
                <span 
                  key={tag}
                  className={`px-2 py-1 text-xs font-semibold rounded border ${
                    idx === 0 ? 'bg-primary/20 text-primary border-primary/40' :
                    idx === 1 ? 'bg-accent/20 text-accent border-accent/40' :
                    'bg-secondary text-secondary-foreground border-border'
                  }`}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Actions Row */}
          <div className="pt-4 border-t-2 border-border space-y-3">
            {/* Show download buttons if available */}
            {(build.youtube_link || build.world_file_url || build.schematic_file_url) && (
              <div className="flex flex-wrap gap-2">
                {build.youtube_link && (
                  <button
                    onClick={handlePlayClick}
                    className="flex-1 min-w-[140px] bg-gradient-to-r from-accent to-accent/90 hover:from-accent/90 hover:to-accent text-accent-foreground font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-all duration-300 transform active:scale-95 sm:hover:scale-[1.02] border-2 border-primary"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span className="text-sm">Watch Tutorial</span>
                  </button>
                )}

                {build.world_file_url && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownload(build.world_file_url!, `${build.title}_world.zip`);
                    }}
                    className="flex-1 min-w-[140px] bg-card hover:bg-muted text-foreground font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-all duration-300 transform active:scale-95 sm:hover:scale-[1.02] border-2 border-border hover:border-primary"
                  >
                    <Download className="w-4 h-4" />
                    <span className="text-sm">World</span>
                  </button>
                )}

                {build.schematic_file_url && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownload(build.schematic_file_url!, `${build.title}_schematic.litematic`);
                    }}
                    className="flex-1 min-w-[140px] bg-card hover:bg-muted text-foreground font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-all duration-300 transform active:scale-95 sm:hover:scale-[1.02] border-2 border-border hover:border-primary"
                  >
                    <Download className="w-4 h-4" />
                    <span className="text-sm">Schematic</span>
                  </button>
                )}
              </div>
            )}

            {/* Show showcase badge for builds without downloads */}
            {!build.youtube_link && !build.world_file_url && !build.schematic_file_url && (
              <div className="text-center py-2">
                <span className="inline-block bg-primary/20 text-primary px-3 py-1.5 rounded border border-primary/40 text-xs font-bold">
                  🏗️ COMMUNITY SHOWCASE
                </span>
              </div>
            )}

            {/* Comments button */}
            {onOpenComments && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenComments(build.id);
                }}
                className="w-full bg-card hover:bg-muted text-foreground font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-all duration-300 transform active:scale-95 sm:hover:scale-[1.02] border-2 border-border hover:border-accent"
              >
                <MessageCircle className="w-4 h-4" />
                <span className="text-sm">View Comments</span>
              </button>
            )}
          </div>
        </div>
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
    </>
  );
};

export default BuildCard;