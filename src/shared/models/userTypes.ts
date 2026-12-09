export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'staff' | 'member';
}

export type Role = 'superadmin' | 'owner' | 'area_manager' | 'branch_manager';

export interface AppConfig {
  apiBaseUrl: string;
  appName: string;
}
