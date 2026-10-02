import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Download } from 'lucide-react';
import { useAdminMode } from '@/contexts/AdminModeContext';
import AdSlot from './AdSlot';
import { AD_SLOTS } from '@/lib/adSlots';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** Number of ads to show while waiting. */
  ads?: number;
  /** Seconds before the download unlocks. */
  seconds?: number;
  title?: string;
  onDownload: () => void;
}

/** Shows ads with a countdown, then unlocks the download. Admins skip straight to it. */
const AdGatedDownload = ({ open, onOpenChange, ads = 1, seconds = 10, title = 'Preparing your download', onDownload }: Props) => {
  const { isAdmin } = useAdminMode();
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (!open) return;
    if (isAdmin) { onDownload(); onOpenChange(false); return; }
    setLeft(seconds);
    const t = setInterval(() => setLeft((s) => (s <= 1 ? (clearInterval(t), 0) : s - 1)), 1000);
    return () => clearInterval(t);
  }, [open, isAdmin, seconds]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isAdmin) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {left > 0 ? `Your download unlocks in ${left}s. Ads keep this site free.` : 'Your download is ready.'}
          </DialogDescription>
        </DialogHeader>
        <Progress value={((seconds - left) / seconds) * 100} className="h-1.5" />
        <div className="space-y-3 min-h-[60px]">
          {Array.from({ length: ads }).map((_, i) => (
            <AdSlot key={i} adSlot={AD_SLOTS.downloadGate} format="rectangle" eager />
          ))}
        </div>
        <Button
          className="w-full rounded-full"
          disabled={left > 0}
          onClick={() => { onDownload(); onOpenChange(false); }}
        >
          <Download className="h-4 w-4 mr-2" /> {left > 0 ? `Download in ${left}s` : 'Download now'}
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default AdGatedDownload;
