import { describe, expect, test } from 'bun:test';
import { requiresIndependentApproval } from '../src/lib/communityModeration';

const adminId = '11111111-1111-1111-1111-111111111111';
const otherAdminId = '22222222-2222-2222-2222-222222222222';

describe('independent community submission approval', () => {
  test('an admin cannot approve their own submission', () => {
    expect(requiresIndependentApproval(adminId, adminId)).toBe(true);
  });

  test('a different admin can approve the submission', () => {
    expect(requiresIndependentApproval(adminId, otherAdminId)).toBe(false);
  });

  test('a signed-out viewer is never treated as the submitting admin', () => {
    expect(requiresIndependentApproval(adminId, null)).toBe(false);
  });
});
