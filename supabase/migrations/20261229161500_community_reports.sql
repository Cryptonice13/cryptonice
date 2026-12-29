-- Community moderation reports. Apply this migration before report actions work in production.
CREATE TABLE IF NOT EXISTS public.community_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'comment', 'user')),
  target_id UUID NOT NULL,
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (reporter_id, target_type, target_id)
);

GRANT SELECT, INSERT ON public.community_reports TO authenticated;
GRANT ALL ON public.community_reports TO service_role;

ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own community reports"
ON public.community_reports
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Users can read own community reports"
ON public.community_reports
FOR SELECT
TO authenticated
USING (auth.uid() = reporter_id);

-- Allow a requester to cancel a still-pending friend request.
CREATE POLICY "Requester can cancel pending friend request"
ON public.friendships
FOR DELETE
TO authenticated
USING (auth.uid() = requester_id AND status = 'pending');
