import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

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
  images?: SubmissionImage[];
}

interface ImageViewerProps {
  submission: Submission | null;
  onClose: () => void;
}

const ImageViewer = ({ submission, onClose }: ImageViewerProps) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  if (!submission) return null;

  // Get all images for this submission
  const allImages = submission.images && submission.images.length > 0
    ? submission.images.map(img => img.image_url)
    : [submission.image_url];

  const handlePrevious = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % allImages.length);
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black/95 rounded-lg">
      <img
        src={allImages[currentImageIndex]}
        alt={`${submission.title} - Image ${currentImageIndex + 1}`}
        className="max-w-full max-h-[90vh] object-contain"
      />
      
      {/* Navigation Buttons */}
      {allImages.length > 1 && (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 h-12 w-12 rounded-full"
            onClick={handlePrevious}
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 h-12 w-12 rounded-full"
            onClick={handleNext}
          >
            <ChevronRight className="h-6 w-6" />
          </Button>
        </>
      )}
      
      {/* Image Counter */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-white px-3 py-1 rounded-full text-sm">
        {currentImageIndex + 1} / {allImages.length}
      </div>

      {/* Build Title */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/60 text-white px-4 py-2 rounded text-sm max-w-[80%] text-center truncate">
        {submission.title}
      </div>
    </div>
  );
};

export default ImageViewer;
