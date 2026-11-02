CREATE OR REPLACE FUNCTION public.public_content_author_name(_kind text, _content_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT p.username FROM public.profiles p JOIN (
   SELECT c.user_id FROM public.comments c JOIN public.builds b ON b.id=c.build_id
   WHERE _kind='build_comment' AND c.id=_content_id AND (b.is_public OR c.user_id=auth.uid() OR public.has_role(auth.uid(),'admin'::public.app_role))
   UNION ALL
   SELECT s.user_id FROM public.community_submissions s
   WHERE _kind='submission' AND s.id=_content_id AND (s.status='approved' OR s.user_id=auth.uid() OR public.has_role(auth.uid(),'admin'::public.app_role))
   UNION ALL
   SELECT c.user_id FROM public.community_submission_comments c JOIN public.community_submissions s ON s.id=c.submission_id
   WHERE _kind='submission_comment' AND c.id=_content_id AND (s.status='approved' OR s.user_id=auth.uid() OR c.user_id=auth.uid() OR public.has_role(auth.uid(),'admin'::public.app_role))
 ) a ON a.user_id=p.user_id LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.public_content_author_name(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_content_author_name(text,uuid) TO anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.community_member_count() RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT count(*) FROM public.profiles; $$;
REVOKE ALL ON FUNCTION public.community_member_count() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_member_count() TO anon,authenticated,service_role;
CREATE OR REPLACE VIEW public.comments_with_usernames WITH (security_invoker=on) AS
SELECT c.id,c.build_id,c.content,c.parent_id,c.created_at,c.updated_at,public.public_content_author_name('build_comment',c.id) AS username FROM public.comments c;
CREATE OR REPLACE VIEW public.community_submissions_public WITH (security_invoker=on) AS
SELECT cs.id,cs.title,cs.description,cs.image_url,cs.status,cs.created_at,cs.updated_at,public.public_content_author_name('submission',cs.id) AS username FROM public.community_submissions cs WHERE cs.status='approved';
CREATE OR REPLACE VIEW public.community_submission_comments_with_usernames WITH (security_invoker=on) AS
SELECT c.id,c.submission_id,c.parent_id,c.content,c.created_at,c.updated_at,c.user_id,public.public_content_author_name('submission_comment',c.id) AS username FROM public.community_submission_comments c;
GRANT SELECT ON public.comments_with_usernames,public.community_submissions_public,public.community_submission_comments_with_usernames TO anon,authenticated;
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON public.profiles;
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid()=user_id);
