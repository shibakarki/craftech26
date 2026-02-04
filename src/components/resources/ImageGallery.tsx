import { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ResourcePreviewImage } from '@/types/minecraft-resources';

interface ImageGalleryProps {
  images: ResourcePreviewImage[];
  resourceName: string;
}

export const ImageGallery = ({ images, resourceName }: ImageGalleryProps) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [loadedImages, setLoadedImages] = useState<Set<number>>(new Set());

  if (!images || images.length === 0) return null;

  const handleImageLoad = (index: number) => {
    setLoadedImages(prev => new Set(prev).add(index));
  };

  const openLightbox = (index: number) => {
    setSelectedIndex(index);
    setLightboxOpen(true);
  };

  const navigate = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      setSelectedIndex(prev => (prev === 0 ? images.length - 1 : prev - 1));
    } else {
      setSelectedIndex(prev => (prev === images.length - 1 ? 0 : prev + 1));
    }
  };

  return (
    <div className="space-y-3">
      {/* Hero Image */}
      <div 
        className="relative overflow-hidden rounded-lg cursor-pointer group"
        onClick={() => openLightbox(0)}
      >
        <div className="aspect-video bg-muted">
          {!loadedImages.has(0) && (
            <div className="absolute inset-0 bg-muted animate-pulse" />
          )}
          <img
            src={images[0].url}
            alt={images[0].alt}
            className={cn(
              "w-full h-full object-cover transition-all duration-300 group-hover:scale-105",
              loadedImages.has(0) ? "opacity-100" : "opacity-0"
            )}
            loading="lazy"
            onLoad={() => handleImageLoad(0)}
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
            {images[0].caption && (
              <span className="text-white text-sm font-medium">{images[0].caption}</span>
            )}
            <ZoomIn className="w-5 h-5 text-white ml-auto" />
          </div>
        </div>
      </div>

      {/* Thumbnail Grid */}
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2">
          {images.slice(1, 5).map((image, idx) => {
            const actualIndex = idx + 1;
            return (
              <button
                key={actualIndex}
                className="relative aspect-video overflow-hidden rounded-md group cursor-pointer"
                onClick={() => openLightbox(actualIndex)}
              >
                <div className="absolute inset-0 bg-muted">
                  {!loadedImages.has(actualIndex) && (
                    <div className="absolute inset-0 bg-muted animate-pulse" />
                  )}
                  <img
                    src={image.url}
                    alt={image.alt}
                    className={cn(
                      "w-full h-full object-cover transition-all duration-300 group-hover:scale-110",
                      loadedImages.has(actualIndex) ? "opacity-100" : "opacity-0"
                    )}
                    loading="lazy"
                    onLoad={() => handleImageLoad(actualIndex)}
                  />
                </div>
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                  <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-5xl p-0 bg-black/95 border-none">
          <div className="relative">
            {/* Close Button */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 z-50 text-white hover:bg-white/20"
              onClick={() => setLightboxOpen(false)}
            >
              <X className="w-6 h-6" />
            </Button>

            {/* Navigation Buttons */}
            {images.length > 1 && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-50 text-white hover:bg-white/20"
                  onClick={() => navigate('prev')}
                >
                  <ChevronLeft className="w-8 h-8" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-50 text-white hover:bg-white/20"
                  onClick={() => navigate('next')}
                >
                  <ChevronRight className="w-8 h-8" />
                </Button>
              </>
            )}

            {/* Main Image */}
            <div className="flex items-center justify-center min-h-[60vh] p-8">
              <img
                src={images[selectedIndex].url}
                alt={images[selectedIndex].alt}
                className="max-w-full max-h-[80vh] object-contain rounded-lg"
              />
            </div>

            {/* Caption and Counter */}
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
              <div className="flex items-center justify-between text-white">
                <div>
                  {images[selectedIndex].caption && (
                    <p className="text-sm font-medium">{images[selectedIndex].caption}</p>
                  )}
                  <p className="text-xs text-white/70">{images[selectedIndex].alt}</p>
                </div>
                <span className="text-sm text-white/70">
                  {selectedIndex + 1} / {images.length}
                </span>
              </div>
            </div>

            {/* Thumbnail Strip */}
            {images.length > 1 && (
              <div className="flex gap-2 justify-center pb-4 px-4">
                {images.map((image, idx) => (
                  <button
                    key={idx}
                    className={cn(
                      "w-16 h-10 rounded overflow-hidden transition-all",
                      selectedIndex === idx 
                        ? "ring-2 ring-primary opacity-100" 
                        : "opacity-50 hover:opacity-75"
                    )}
                    onClick={() => setSelectedIndex(idx)}
                  >
                    <img
                      src={image.url}
                      alt={image.alt}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
