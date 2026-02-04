import { ExternalLink, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ResourceAttributionProps {
  resourceName: string;
  sourceUrl: string;
  sourceName?: string;
}

export const ResourceAttribution = ({ 
  resourceName, 
  sourceUrl,
  sourceName = 'Modrinth'
}: ResourceAttributionProps) => {
  return (
    <Alert className="bg-muted/50 border-muted">
      <Info className="h-4 w-4" />
      <AlertDescription className="text-xs text-muted-foreground">
        Preview images are sourced from official pages. All images belong to {resourceName}'s respective creators.{' '}
        <a 
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-primary hover:underline"
        >
          View on {sourceName}
          <ExternalLink className="w-3 h-3" />
        </a>
      </AlertDescription>
    </Alert>
  );
};
