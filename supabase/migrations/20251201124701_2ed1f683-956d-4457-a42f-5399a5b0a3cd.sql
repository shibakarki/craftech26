-- Create community_submission_images table for multiple images per submission
CREATE TABLE IF NOT EXISTS public.community_submission_images (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  submission_id uuid NOT NULL REFERENCES public.community_submissions(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.community_submission_images ENABLE ROW LEVEL SECURITY;

-- RLS Policies for community_submission_images
CREATE POLICY "Anyone can view images of approved submissions"
ON public.community_submission_images
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.community_submissions
    WHERE community_submissions.id = community_submission_images.submission_id
    AND community_submissions.status = 'approved'
  )
);

CREATE POLICY "Users can view images of their own submissions"
ON public.community_submission_images
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.community_submissions
    WHERE community_submissions.id = community_submission_images.submission_id
    AND community_submissions.user_id = auth.uid()
  )
);

CREATE POLICY "Authenticated users can insert images to their submissions"
ON public.community_submission_images
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.community_submissions
    WHERE community_submissions.id = community_submission_images.submission_id
    AND community_submissions.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update images of their own pending submissions"
ON public.community_submission_images
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.community_submissions
    WHERE community_submissions.id = community_submission_images.submission_id
    AND community_submissions.user_id = auth.uid()
    AND community_submissions.status = 'pending'
  )
);

CREATE POLICY "Users can delete images of their own pending submissions"
ON public.community_submission_images
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.community_submissions
    WHERE community_submissions.id = community_submission_images.submission_id
    AND community_submissions.user_id = auth.uid()
    AND community_submissions.status = 'pending'
  )
);

CREATE POLICY "Admins can manage all submission images"
ON public.community_submission_images
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create index for better query performance
CREATE INDEX idx_community_submission_images_submission_id 
ON public.community_submission_images(submission_id);

-- Create trigger for updating updated_at
CREATE TRIGGER update_community_submission_images_updated_at
BEFORE UPDATE ON public.community_submission_images
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();