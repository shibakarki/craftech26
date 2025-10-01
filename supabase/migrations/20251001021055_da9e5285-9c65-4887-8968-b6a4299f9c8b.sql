-- Delete all user-related data
-- This will remove all users and their associated data

-- Delete all user favorites
DELETE FROM public.user_favorites;

-- Delete all comments
DELETE FROM public.comments;

-- Delete all community submissions
DELETE FROM public.community_submissions;

-- Delete all profiles (this must be done before deleting auth users)
DELETE FROM public.profiles;

-- Delete all users from auth.users (this is the main user table)
-- This will cascade delete any remaining related data
DELETE FROM auth.users;