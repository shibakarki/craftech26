import { Progress } from '@/components/ui/progress';
import { CheckCircle, Loader2 } from 'lucide-react';

interface UploadProgressBarProps {
  progress: number;
  isComplete: boolean;
  label?: string;
}

const UploadProgressBar = ({ progress, isComplete, label = 'Uploading...' }: UploadProgressBarProps) => {
  return (
    <div className="space-y-2 py-2">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-muted-foreground">
          {isComplete ? (
            <CheckCircle className="h-4 w-4 text-green-500" />
          ) : (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          {isComplete ? 'Upload complete!' : label}
        </span>
        <span className="font-medium">{Math.round(progress)}%</span>
      </div>
      <Progress value={progress} className="h-2" />
    </div>
  );
};

export default UploadProgressBar;
