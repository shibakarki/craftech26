-- Drop the existing admin policy if it exists
DROP POLICY IF EXISTS "Admins can manage all community submissions" ON community_submissions;

-- Create a comprehensive admin SELECT policy
CREATE POLICY "Admins can view all community submissions"
ON community_submissions
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- Create admin UPDATE policy
CREATE POLICY "Admins can update all community submissions"
ON community_submissions
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- Create admin DELETE policy
CREATE POLICY "Admins can delete all community submissions"
ON community_submissions
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role = 'admin'
  )
);