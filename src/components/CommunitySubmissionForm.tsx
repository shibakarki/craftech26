import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Send, X } from 'lucide-react';
import UploadProgressBar from './UploadProgressBar';
import BuildSuggestionPanel from './community/BuildSuggestionPanel';
import { requestBuildSuggestions, parseLabels, MAX_UPLOAD_BYTES, IMAGE_TYPES, MAX_SCREENSHOTS, type BuildSuggestions } from '@/lib/buildSuggestions';
import { Skeleton } from '@/components/ui/skeleton';

interface CommunitySubmissionFormProps {
  onSubmissionSuccess?: () => void;
}

const CommunitySubmissionForm = ({ onSubmissionSuccess }: CommunitySubmissionFormProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [screenshots, setScreenshots] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [styles, setStyles] = useState('');
  const [tags, setTags] = useState('');
  const [suggestions, setSuggestions] = useState<BuildSuggestions | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestionError, setSuggestionError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadComplete, setUploadComplete] = useState(false);
  const { user, loading } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    const urls = screenshots.map(file => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [screenshots]);

  const suggestDetails = async () => {
    if (suggesting || uploading || !screenshots.length) return;
    setSuggesting(true);
    setSuggestionError('');
    try { setSuggestions(await requestBuildSuggestions(screenshots)); }
    catch (error) { setSuggestionError(error instanceof Error ? error.message : 'Could not suggest build details.'); }
    finally { setSuggesting(false); }
  };

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      const validImages = newFiles.filter(file => IMAGE_TYPES.includes(file.type) && file.size <= MAX_UPLOAD_BYTES);
      
      if (validImages.length !== newFiles.length) {
        toast({
          title: "Invalid file type",
          description: "Choose JPEG, PNG, or WebP images up to 10 MB each.",
          variant: "destructive"
        });
      }
      
      if (screenshots.length + validImages.length > MAX_SCREENSHOTS) {
        toast({
          title: "Too many screenshots",
          description: "You can upload maximum 5 screenshots.",
          variant: "destructive"
        });
        return;
      }
      
      setScreenshots(prev => [...prev, ...validImages]);
      setSuggestions(null);
      setSuggestionError('');
      e.target.value = '';
    }
  };

  const removeScreenshot = (index: number) => {
    setScreenshots(prev => prev.filter((_, i) => i !== index));
    setSuggestions(null);
    setSuggestionError('');
  };

  const uploadScreenshots = async (files: File[]): Promise<string[]> => {
    if (!user) throw new Error('Sign in before uploading.');
    const urls: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileExt = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp';
      const fileName = `${user.id}/${crypto.randomUUID()}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('community-images')
        .upload(fileName, file);

      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from('community-images')
        .getPublicUrl(data.path);

      urls.push(urlData.publicUrl);
      // Update progress: uploading screenshots is 70% of total
      setUploadProgress(((i + 1) / files.length) * 70);
    }
    return urls;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || uploading || suggesting || !title.trim() || screenshots.length === 0) return;
    let architecturalStyles: string[], chosenTags: string[];
    try {
      architecturalStyles = parseLabels(styles, 4);
      chosenTags = parseLabels(tags, 10);
    } catch {
      toast({ title: 'Check styles and tags', description: 'Use up to 4 styles and 10 tags, each 40 characters or fewer.', variant: 'destructive' });
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadComplete(false);
    try {
      const screenshotUrls = await uploadScreenshots(screenshots);
      
      setUploadProgress(80);

      const { data: submissionData, error: submissionError } = await supabase
        .from('community_submissions')
        .insert([
          {
            user_id: user.id,
            title: title.trim(),
            description: description.trim() || null,
            architectural_styles: architecturalStyles,
            tags: chosenTags,
            image_url: screenshotUrls[0],
            status: 'pending'
          }
        ])
        .select()
        .single();

      if (submissionError) throw submissionError;

      setUploadProgress(90);

      const imageRecords = screenshotUrls.map((url, index) => ({
        submission_id: submissionData.id,
        image_url: url,
        display_order: index
      }));

      const { error: imagesError } = await supabase
        .from('community_submission_images')
        .insert(imageRecords);

      if (imagesError) throw imagesError;

      setUploadProgress(100);
      setUploadComplete(true);

      // Wait a moment to show completion
      await new Promise(r => setTimeout(r, 1500));

      setTitle('');
      setDescription('');
      setScreenshots([]);
      setStyles('');
      setTags('');
      setSuggestions(null);
      setSuggestionError('');
      setUploadProgress(0);
      setUploadComplete(false);
      
      toast({
        title: "Submission sent!",
        description: "Your build has been submitted for review. We'll review it soon!"
      });

      onSubmissionSuccess?.();
    } catch (error) {
      console.error('Error submitting:', error);
      toast({
        title: "Error submitting",
        description: "Failed to submit your build. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <Skeleton className="h-64 w-full" />;
  if (!user) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            <a href="/auth" className="text-accent hover:underline">
              Sign in
            </a>{' '}
            to submit your builds to the community showcase
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit Your Build Screenshots</CardTitle>
        <CardDescription>
          Share screenshots of your Minecraft creation. Upload 1-5 screenshots for review.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Build Title *</Label>
            <Input id="title" placeholder="My Awesome Castle" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} disabled={uploading} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" placeholder="Tell us about your build..." value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} disabled={uploading} className="min-h-[100px]" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="screenshots">Screenshots * (1-5 images)</Label>
            <Input id="screenshots" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleScreenshotChange} disabled={screenshots.length >= MAX_SCREENSHOTS || uploading || suggesting} />
            <p className="text-sm text-muted-foreground">{screenshots.length}/5 screenshots uploaded</p>
            {screenshots.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                {screenshots.map((screenshot, index) => (
                  <div key={index} className="relative">
                    <img src={previews[index]} alt={`Screenshot ${index + 1}`} className="w-full aspect-video object-cover rounded border" />
                    <Button type="button" variant="destructive" size="icon" aria-label={`Remove screenshot ${index + 1}`} title={`Remove screenshot ${index + 1}`} disabled={uploading || suggesting} className="absolute top-1 right-1" onClick={() => removeScreenshot(index)}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <BuildSuggestionPanel busy={suggesting} disabled={!screenshots.length || uploading}
            suggestions={suggestions} error={suggestionError} onSuggest={suggestDetails}
            onApply={() => {
              if (!suggestions) return;
              setStyles(suggestions.architectural_styles.join(', '));
              setTags(suggestions.tags.join(', '));
              if (suggestions.description) setDescription(suggestions.description);
              setSuggestions(null);
              toast({ title: 'Suggestions applied', description: 'Your build details are ready to review and edit.' });
            }} onDismiss={() => setSuggestions(null)} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="build-styles">Architectural styles</Label>
              <Input id="build-styles" placeholder="Medieval, Gothic" value={styles} disabled={uploading} onChange={e => setStyles(e.target.value)} />
            </div>
            <div className="space-y-2"><Label htmlFor="build-tags">Tags</Label>
              <Input id="build-tags" placeholder="Castle, towers, survival" value={tags} disabled={uploading} onChange={e => setTags(e.target.value)} />
            </div>
          </div>

          {uploading && (
            <UploadProgressBar progress={uploadProgress} isComplete={uploadComplete} label="Uploading screenshots..." />
          )}

          <Button type="submit" disabled={uploading || suggesting || !title.trim() || screenshots.length === 0} className="w-full">
            <Send className="h-4 w-4 mr-2" />
            {uploading ? 'Submitting...' : 'Submit Screenshots'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default CommunitySubmissionForm;
