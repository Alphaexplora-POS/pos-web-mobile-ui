import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '../../features/auth/hooks/useAuth';
import type { Role } from '../models/userTypes';

interface RoleContextValue {
  role: Role;
  isOwner: boolean;
  /** Owner or area manager: sees every branch of the workspace (billing/branch setup stay owner-only). */
  isTenantWide: boolean;
  isSuperAdmin: boolean;
  isPharmacy: boolean;
}

const RoleContext = createContext<RoleContextValue | null>(null);

export const RoleProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { session } = useAuth();
  const role: Role = session ? session.role : 'owner';

  return (
    <RoleContext.Provider
      value={{
        role,
        isOwner: role === 'owner',
        isTenantWide: role === 'owner' || role === 'area_manager',
        isSuperAdmin: role === 'superadmin',
        isPharmacy: session?.businessType === 'pharmacy',
      }}
    >
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = (): RoleContextValue => {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used within RoleProvider');
  return ctx;
};