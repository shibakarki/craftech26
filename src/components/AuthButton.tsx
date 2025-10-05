import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import { LogIn, LogOut, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

const AuthButton = () => {
  const { user, signOut, loading } = useAuth();
  const { isAdmin } = useAdmin();
  const [username, setUsername] = useState<string>('');

  useEffect(() => {
    const fetchUsername = async () => {
      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('username')
          .eq('user_id', user.id)
          .single();
        
        if (data) {
          setUsername(data.username);
        }
      }
    };

    fetchUsername();
  }, [user]);

  if (loading) {
    return (
      <Button variant="ghost" disabled>
        <User className="h-4 w-4 mr-2" />
        Loading...
      </Button>
    );
  }

  if (user) {
    const displayName = isAdmin ? 'admin' : username;
    
    return (
      <div className="flex items-center gap-3">
        {displayName && (
          <Link to="/profile">
            <Button variant="outline" className="text-sm font-medium">
              <User className="h-4 w-4 mr-2" />
              {displayName}
            </Button>
          </Link>
        )}
        <Button
          onClick={() => signOut()}
          className="bg-accent hover:bg-accent/90 text-accent-foreground"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sign Out
        </Button>
      </div>
    );
  }

  return (
    <Link to="/auth">
      <Button
        className="bg-accent hover:bg-accent/90 text-accent-foreground"
      >
        <LogIn className="h-4 w-4 mr-2" />
        Sign In
      </Button>
    </Link>
  );
};

export default AuthButton;