import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, User } from 'lucide-react';
import LikeButton from '@/components/community/LikeButton';
import SubmissionComments from '@/components/community/SubmissionComments';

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
  username?: string;
  created_at?: string;
  like_count?: number;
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
    <div className="grid h-full max-h-[90vh] w-full grid-cols-1 overflow-hidden rounded-lg bg-background md:grid-cols-[minmax(0,1fr)_380px]">
      {/* Image side */}
      <div className="relative flex min-h-[45vh] items-center justify-center bg-black/95">
        <img
          src={allImages[currentImageIndex]}
          alt={`${submission.title} - Image ${currentImageIndex + 1}`}
          className="max-h-[90vh] max-w-full object-contain"
        />
        {allImages.length > 1 && (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="absolute left-3 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full text-white hover:bg-white/20"
              onClick={handlePrevious}
              aria-label="Previous image"
            >
              <ChevronLeft className="h-6 w-6" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-3 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full text-white hover:bg-white/20"
              onClick={handleNext}
              aria-label="Next image"
            >
              <ChevronRight className="h-6 w-6" />
            </Button>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
              {currentImageIndex + 1} / {allImages.length}
            </div>
          </>
        )}
      </div>

      {/* Details + comments */}
      <div className="flex max-h-[90vh] flex-col overflow-y-auto p-5">
        <div className="space-y-3">
          <h2 className="text-xl font-bold leading-tight">{submission.title}</h2>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <User className="h-3.5 w-3.5" />
            <span>by {submission.username || 'Anonymous'}</span>
            {submission.created_at && (
              <span>· {new Date(submission.created_at).toLocaleDateString()}</span>
            )}
          </div>
          {submission.description && (
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">{submission.description}</p>
          )}
          <div className="flex items-center gap-2">
            <LikeButton submissionId={submission.id} initialCount={submission.like_count ?? 0} />
          </div>
        </div>

        <div className="mt-6 border-t pt-5">
          <SubmissionComments submissionId={submission.id} />
        </div>
      </div>
    </div>
  );
};

export default ImageViewer;
