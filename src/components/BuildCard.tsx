import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Play, MessageCircle, Heart, Share2, ExternalLink, Box } from 'lucide-react';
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
  channel_name?: string;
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

  const handleFavorite = () => {
    toggleFavorite(build.id);
  };

  const handleShare = () => {
    const url = `${window.location.origin}/build/${build.id}`;
    navigator.clipboard.writeText(url);
    toast({
      title: "Link copied!",
      description: "Build link copied to clipboard",
    });
  };

  const handlePlayClick = () => {
    if (build.youtube_link) {
      setShowVideoDialog(true);
    }
  };

  const getYoutubeEmbedUrl = (url: string) => {
    const videoId = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/)?.[1];
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getTagStyle = (index: number) => {
    const styles = [
      'bg-tag-blue text-tag-blue-text',
      'bg-tag-green text-tag-green-text',
      'bg-tag-purple text-tag-purple-text',
      'bg-tag-orange text-tag-orange-text',
    ];
    return styles[index % styles.length];
  };

  return (
    <>
      <article className="group bg-card rounded-2xl overflow-hidden transition-all duration-300 border border-border/60 hover:border-primary/30 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-1">
        {/* Thumbnail Section - 16:9 Aspect Ratio */}
        <div className="relative aspect-video overflow-hidden">
          {build.thumbnail_url ? (
            <img
              src={build.thumbnail_url}
              alt={build.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-muted to-muted/60 flex items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Play className="w-8 h-8 text-primary" />
              </div>
            </div>
          )}

          {/* Category Pills - Top Left Inside Thumbnail */}
          {build.categories.length > 0 && (
            <div className="absolute top-3 left-3 flex gap-1.5 z-10">
              {build.categories.slice(0, 2).map((category, idx) => (
                <span
                  key={category}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide backdrop-blur-sm ${getTagStyle(idx)}`}
                >
                  {category}
                </span>
              ))}
            </div>
          )}

          {/* Hover Overlay with Play Button */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300" />
          
          {build.youtube_link && (
            <button
              onClick={handlePlayClick}
              className="absolute inset-0 flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-all duration-300 z-10"
              aria-label="Play tutorial video"
            >
              <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center transform scale-100 lg:scale-90 lg:group-hover:scale-100 transition-transform duration-300 shadow-lg">
                <Play className="w-6 h-6 text-primary-foreground fill-primary-foreground ml-0.5" />
              </div>
            </button>
          )}

          {/* Quick Actions - Bottom Right */}
          <div className="absolute bottom-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 z-10">
            <button
              onClick={handleFavorite}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 backdrop-blur-md ${
                isFavorite 
                  ? 'bg-destructive text-destructive-foreground' 
                  : 'bg-card/90 text-foreground hover:bg-card'
              }`}
              aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            <button
              onClick={handleShare}
              className="w-9 h-9 rounded-full bg-card/90 text-foreground backdrop-blur-md flex items-center justify-center transition-all duration-200 hover:bg-card"
              aria-label="Share build"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-5 space-y-4">
          {/* Title & Meta */}
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors duration-200">
              {build.title}
            </h3>
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
              {build.channel_name && (
                <>
                  <span className="text-foreground/70">By {build.channel_name}</span>
                  <span>·</span>
                </>
              )}
              <span>{formatDate(build.created_at)}</span>
            </div>
          </div>

          {/* Description */}
          {build.description && (
            <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
              {build.description}
            </p>
          )}

          {/* Tags */}
          {build.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {build.tags.slice(0, 3).map((tag) => (
                <span 
                  key={tag}
                  className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-muted text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-3 flex flex-col gap-2">
            {build.schematic_file_url && (
              <button
                onClick={() => navigate(`/3d-view?file=${encodeURIComponent(build.schematic_file_url!)}`)}
                className="w-full h-10 rounded-full bg-accent text-accent-foreground font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200 hover:bg-accent/90 active:scale-[0.98] shadow-sm"
              >
                <Box className="w-4 h-4" />
                View in 3D
              </button>
            )}
            <button
              onClick={() => navigate(`/build/${build.id}`)}
              className={`w-full h-10 rounded-full font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] ${
                build.schematic_file_url
                  ? 'bg-muted text-foreground hover:bg-muted/80'
                  : 'bg-primary text-primary-foreground hover:bg-primary-hover'
              }`}
            >
              <ExternalLink className="w-4 h-4" />
              View Details
            </button>

            {onOpenComments && (
              <button
                onClick={() => onOpenComments(build.id)}
                className="w-full h-9 rounded-full bg-muted text-muted-foreground font-medium text-sm flex items-center justify-center gap-2 transition-all duration-200 hover:bg-muted/80 hover:text-foreground active:scale-[0.98]"
              >
                <MessageCircle className="w-4 h-4" />
                Comments
              </button>
            )}
          </div>
        </div>
      </article>

      {/* YouTube Video Dialog */}
      {build.youtube_link && (
        <Dialog open={showVideoDialog} onOpenChange={setShowVideoDialog}>
          <DialogContent className="max-w-4xl p-0 overflow-hidden rounded-2xl">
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
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

export default BuildCard;
