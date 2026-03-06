import { createContext, useContext, useState, ReactNode } from 'react';
import { useAdmin } from '@/hooks/useAdmin';

interface AdminModeContextType {
  isModeration: boolean;
  toggleMode: () => void;
  isAdmin: boolean;
  adminLoading: boolean;
}

const AdminModeContext = createContext<AdminModeContextType>({
  isModeration: false,
  toggleMode: () => {},
  isAdmin: false,
  adminLoading: true,
});

export const useAdminMode = () => useContext(AdminModeContext);

export const AdminModeProvider = ({ children }: { children: ReactNode }) => {
  const { isAdmin, loading: adminLoading } = useAdmin();
  const [isModeration, setIsModeration] = useState(false);

  const toggleMode = () => {
    if (isAdmin) {
      setIsModeration((prev) => !prev);
    }
  };

  return (
    <AdminModeContext.Provider value={{ isModeration, toggleMode, isAdmin, adminLoading }}>
      {children}
    </AdminModeContext.Provider>
  );
};
