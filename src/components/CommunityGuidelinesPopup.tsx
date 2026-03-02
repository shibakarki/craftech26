import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Heart, MessageCircle, Shield } from 'lucide-react';

interface CommunityGuidelinesPopupProps {
  open: boolean;
  onClose: () => void;
}

const CommunityGuidelinesPopup = ({ open, onClose }: CommunityGuidelinesPopupProps) => {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Heart className="h-5 w-5 text-red-500" />
            Welcome to the Community!
          </DialogTitle>
          <DialogDescription>
            A quick reminder from our admin and fellow builders
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="flex items-start gap-3">
            <MessageCircle className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium">Be Kind & Respectful</p>
              <p className="text-xs text-muted-foreground">
                Treat everyone with respect. No harassment, hate speech, or personal attacks.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium">Keep It Constructive</p>
              <p className="text-xs text-muted-foreground">
                Give helpful feedback on builds. Encourage creativity and celebrate each other's work.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Heart className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium">Share & Inspire</p>
              <p className="text-xs text-muted-foreground">
                Submit your best builds, help others learn, and be part of a positive community.
              </p>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={onClose} className="w-full">
            I'll be respectful — Let's go!
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CommunityGuidelinesPopup;
