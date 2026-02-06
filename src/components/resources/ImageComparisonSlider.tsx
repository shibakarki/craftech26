import { useState, useRef, useCallback, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';

interface ImageComparisonSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  beforeAlt: string;
  afterAlt: string;
  className?: string;
}

export const ImageComparisonSlider = ({
  beforeImage,
  afterImage,
  beforeLabel = 'Vanilla',
  afterLabel = 'With Shader',
  beforeAlt,
  afterAlt,
  className
}: ImageComparisonSliderProps) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const [imagesLoaded, setImagesLoaded] = useState({ before: false, after: false });
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = useCallback(() => {
    setIsDragging(true);
  }, []);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDragging || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const x = clientX - rect.left;
    const percentage = Math.min(Math.max((x / rect.width) * 100, 0), 100);
    setSliderPosition(percentage);
  }, [isDragging]);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleMouseMove);
      window.addEventListener('touchend', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.min(Math.max((x / rect.width) * 100, 0), 100);
    setSliderPosition(percentage);
  }, []);

  const bothLoaded = imagesLoaded.before && imagesLoaded.after;

  return (
    <div className={cn("space-y-3", className)}>
      <div 
        ref={containerRef}
        className="relative aspect-video rounded-lg overflow-hidden cursor-ew-resize select-none group"
        onClick={handleClick}
        onMouseDown={handleMouseDown}
        onTouchStart={handleMouseDown}
      >
        {/* Loading skeleton */}
        {!bothLoaded && (
          <div className="absolute inset-0 bg-muted animate-pulse z-10" />
        )}

        {/* After Image (Full width, bottom layer) */}
        <img
          src={afterImage}
          alt={afterAlt}
          className={cn(
            "absolute inset-0 w-full h-full object-cover transition-opacity",
            bothLoaded ? "opacity-100" : "opacity-0"
          )}
          loading="lazy"
          onLoad={() => setImagesLoaded(prev => ({ ...prev, after: true }))}
          draggable={false}
        />

        {/* Before Image (Clipped) */}
        <div 
          className="absolute inset-0 overflow-hidden"
          style={{ width: `${sliderPosition}%` }}
        >
          <img
            src={beforeImage}
            alt={beforeAlt}
            className={cn(
              "absolute inset-0 h-full object-cover transition-opacity",
              bothLoaded ? "opacity-100" : "opacity-0"
            )}
            style={{ 
              width: containerRef.current ? `${containerRef.current.offsetWidth}px` : '100%',
              maxWidth: 'none'
            }}
            loading="lazy"
            onLoad={() => setImagesLoaded(prev => ({ ...prev, before: true }))}
            draggable={false}
          />
        </div>

        {/* Slider Line */}
        <div 
          className={cn(
            "absolute top-0 bottom-0 w-1 bg-white shadow-lg transition-opacity",
            bothLoaded ? "opacity-100" : "opacity-0"
          )}
          style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
        >
          {/* Slider Handle */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center">
            <div className="flex items-center gap-0.5">
              <svg className="w-3 h-3 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <path d="M15 18l-6-6 6-6" />
              </svg>
              <svg className="w-3 h-3 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </div>
          </div>
        </div>

        {/* Labels */}
        <div className={cn(
          "absolute top-3 left-3 px-2 py-1 bg-black/70 text-white text-xs font-medium rounded transition-opacity",
          bothLoaded ? "opacity-100" : "opacity-0"
        )}>
          {beforeLabel}
        </div>
        <div className={cn(
          "absolute top-3 right-3 px-2 py-1 bg-black/70 text-white text-xs font-medium rounded transition-opacity",
          bothLoaded ? "opacity-100" : "opacity-0"
        )}>
          {afterLabel}
        </div>

        {/* Instruction overlay on first hover */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-black/60 text-white text-sm px-4 py-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            Drag to compare
          </div>
        </div>
      </div>

      {/* Mobile-friendly slider control */}
      <div className="px-2 md:hidden">
        <Slider
          value={[sliderPosition]}
          onValueChange={([value]) => setSliderPosition(value)}
          max={100}
          step={1}
          className="w-full"
        />
      </div>
    </div>
  );
};
