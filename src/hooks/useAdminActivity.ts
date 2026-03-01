import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface AdminActivity {
  id: string;
  admin_user_id: string;
  action_type: string;
  target_type: string;
  target_id: string;
  details: Record<string, any>;
  created_at: string;
}

export const useAdminActivity = () => {
  const { user } = useAuth();
  const [activities, setActivities] = useState<AdminActivity[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActivities = async (limit = 50) => {
    try {
      setLoading(true);
      const { data, error } = await (supabase as any)
        .from('admin_activity_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error('Error fetching admin activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const logActivity = async (
    actionType: string,
    targetType: string,
    targetId: string,
    details: Record<string, any> = {}
  ) => {
    if (!user) return;

    try {
      const { error } = await (supabase as any)
        .from('admin_activity_log')
        .insert([{
          admin_user_id: user.id,
          action_type: actionType,
          target_type: targetType,
          target_id: targetId,
          details,
        }]);

      if (error) throw error;
    } catch (error) {
      console.error('Error logging admin activity:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchActivities();
    }
  }, [user]);

  return { activities, loading, logActivity, fetchActivities };
};
