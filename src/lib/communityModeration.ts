export const requiresIndependentApproval = (
  submissionUserId: string,
  currentUserId: string | null | undefined,
) => Boolean(currentUserId && submissionUserId === currentUserId);
