import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Download, Play, MessageCircle, Heart, Share2, Star, Eye } from 'lucide-react';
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
  const [showTooltip, setShowTooltip] = useState<string | null>(null);
  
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
    if (navigator.share) {
      navigator.share({
        title: build.title,
        url: url
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url);
      toast({
        title: "Link copied!",
        description: "Build link copied to clipboard",
      });
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num;
  };

  return (
    <div 
      className="bg-[#2D2D2D] rounded-lg shadow-2xl overflow-hidden w-full transition-all duration-300 hover:shadow-3xl border-4 border-[#B0B0B0] hover:border-[#55A630] cursor-pointer"
      onClick={handleCardClick}
    >
      {/* Thumbnail Section */}
      <div className="relative h-64 overflow-hidden group">
        <Dialog>
          <DialogTrigger asChild>
            <div 
              className="w-full h-full cursor-pointer"
              onClick={(e) => e.stopPropagation()}
            >
              {build.thumbnail_url ? (
                <img
                  src={build.thumbnail_url}
                  alt={build.title}
                  className="w-full h-full object-cover transition-all duration-500 sm:group-hover:scale-105 sm:group-hover:brightness-110"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#6B4226] via-[#5A3A1A] to-[#6B4226] relative transition-all duration-500 sm:group-hover:scale-105">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-24 h-24 rounded-lg bg-[#2D2D2D]/60 backdrop-blur-sm flex items-center justify-center border-2 border-[#55A630]/40">
                      <Play className="w-12 h-12 text-[#55A630]/70 fill-[#55A630]/70" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </DialogTrigger>
          <DialogContent className="max-w-4xl">
            <img
              src={build.thumbnail_url}
              alt={build.title}
              className="w-full h-auto rounded-lg"
            />
          </DialogContent>
        </Dialog>

        {/* Dark Overlay on Hover */}
        <div className="hidden sm:block absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

        {/* Play Button on Hover */}
        {build.youtube_link && (
          <div className="hidden sm:flex absolute inset-0 items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none">
            <div className="bg-[#FFD700] rounded-full p-6 transform scale-75 group-hover:scale-100 transition-all duration-300 shadow-2xl border-4 border-[#55A630]">
              <Play className="w-12 h-12 text-[#1E1E1E] fill-[#1E1E1E]" />
            </div>
          </div>
        )}

        {/* Top Badges */}
        {build.categories.length > 0 && (
          <div className="absolute top-3 left-3 flex gap-2 z-10">
            {build.categories.slice(0, 2).map((category, idx) => (
              <div
                key={category}
                className={`px-2.5 py-1 rounded text-[#1E1E1E] text-xs font-bold shadow-lg border-2 ${
                  idx === 0 
                    ? 'bg-[#55A630] border-[#FFD700]' 
                    : 'bg-[#FFD700] border-[#55A630]'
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
                ? 'bg-[#FFD700] text-[#1E1E1E] border-[#FFD700]' 
                : 'bg-[#1E1E1E]/80 text-[#F0F0F0] border-[#B0B0B0]'
            }`}
            aria-label="Add to favorites"
          >
            <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>

          <button
            onClick={handleShare}
            className="p-2.5 rounded-full bg-[#1E1E1E]/80 text-[#F0F0F0] backdrop-blur-md transition-all duration-300 transform active:scale-95 sm:hover:scale-110 border-2 border-[#B0B0B0] hover:border-[#3DBFFF]"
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
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#F0F0F0] mb-2 leading-tight sm:hover:text-[#55A630] transition-colors">
            {build.title}
          </h3>
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#B0B0B0] flex-wrap">
            <span>{new Date(build.created_at).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Description */}
        {build.description && (
          <p className="text-[#B0B0B0] text-sm sm:text-base leading-relaxed line-clamp-2 sm:hover:text-[#F0F0F0] transition-colors mb-4">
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
                  idx === 0 ? 'bg-[#55A630]/20 text-[#55A630] border-[#55A630]/40' :
                  idx === 1 ? 'bg-[#3DBFFF]/20 text-[#3DBFFF] border-[#3DBFFF]/40' :
                  'bg-[#FFD700]/20 text-[#FFD700] border-[#FFD700]/40'
                }`}
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Actions Row */}
        <div className="pt-4 border-t-2 border-[#B0B0B0] space-y-3">
          {/* Show download buttons if available */}
          {(build.youtube_link || build.world_file_url || build.schematic_file_url) && (
            <div className="flex flex-wrap gap-2">
              {build.youtube_link && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(build.youtube_link, '_blank');
                  }}
                  className="flex-1 min-w-[140px] bg-gradient-to-r from-[#FFD700] to-[#FFED4E] hover:from-[#FFED4E] hover:to-[#FFD700] text-[#1E1E1E] font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-all duration-300 transform active:scale-95 sm:hover:scale-[1.02] border-2 border-[#55A630]"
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
                  className="flex-1 min-w-[140px] bg-[#2D2D2D] hover:bg-[#3D3D3D] text-[#F0F0F0] font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-all duration-300 transform active:scale-95 sm:hover:scale-[1.02] border-2 border-[#B0B0B0] hover:border-[#55A630]"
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
                  className="flex-1 min-w-[140px] bg-[#2D2D2D] hover:bg-[#3D3D3D] text-[#F0F0F0] font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-all duration-300 transform active:scale-95 sm:hover:scale-[1.02] border-2 border-[#B0B0B0] hover:border-[#55A630]"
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
              <span className="inline-block bg-[#55A630]/20 text-[#55A630] px-3 py-1.5 rounded border border-[#55A630]/40 text-xs font-bold">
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
              className="w-full bg-[#2D2D2D] hover:bg-[#3D3D3D] text-[#F0F0F0] font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-all duration-300 transform active:scale-95 sm:hover:scale-[1.02] border-2 border-[#B0B0B0] hover:border-[#3DBFFF]"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="text-sm">View Comments</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default BuildCard;