import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Sparkles, Check, X } from 'lucide-react';
import type { BuildSuggestions } from '@/lib/buildSuggestions';

interface Props {
  busy: boolean;
  disabled: boolean;
  suggestions: BuildSuggestions | null;
  error: string;
  onSuggest: () => void;
  onApply: () => void;
  onDismiss: () => void;
}
export default function BuildSuggestionPanel({ busy, disabled, suggestions, error, onSuggest, onApply, onDismiss }: Props) {
  return <section className="space-y-3 border-y border-border py-4" aria-label="AI build suggestions" aria-busy={busy}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" /> Build inspiration</h3>
      <Button type="button" variant="outline" className="gap-2" disabled={disabled || busy} onClick={onSuggest}>
        <Sparkles className="h-4 w-4" />{busy ? 'Analyzing…' : suggestions ? 'Suggest again' : 'Suggest with AI'}
      </Button>
    </div>
    <p className="text-xs text-muted-foreground">Selected screenshots are sent to AI Gateway and use workspace AI credits. Review before applying.</p>
    {busy && <div role="status" className="space-y-2"><span className="text-sm text-muted-foreground">Studying your screenshots…</span><Skeleton className="h-5 w-2/3" /><Skeleton className="h-14 w-full" /></div>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {suggestions && !busy && <div className="space-y-3" aria-live="polite">
      {suggestions.architectural_styles.length > 0 && <div><h4 className="mb-2 text-xs font-medium text-muted-foreground">Architectural styles</h4><div className="flex flex-wrap gap-2">{suggestions.architectural_styles.map(style => <Badge key={style} variant="secondary">{style}</Badge>)}</div></div>}
      {suggestions.tags.length > 0 && <div><h4 className="mb-2 text-xs font-medium text-muted-foreground">Tags</h4><div className="flex flex-wrap gap-2">{suggestions.tags.map(tag => <Badge key={tag} variant="outline">{tag}</Badge>)}</div></div>}
      {suggestions.description && <p className="text-sm leading-relaxed">{suggestions.description}</p>}
      {suggestions.note && <p className="text-xs text-muted-foreground">{suggestions.note}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="gap-2" onClick={onApply} disabled={!suggestions.description && !suggestions.tags.length && !suggestions.architectural_styles.length}><Check className="h-4 w-4" />Apply suggestions</Button>
        <Button type="button" variant="ghost" className="gap-2" onClick={onDismiss}><X className="h-4 w-4" />Dismiss</Button>
      </div>
    </div>}
  </section>;
}