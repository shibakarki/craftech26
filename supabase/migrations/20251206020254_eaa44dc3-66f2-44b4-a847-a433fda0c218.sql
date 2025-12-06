-- Fix security definer view by setting security_invoker
ALTER VIEW public.comments_with_usernames SET (security_invoker = on);