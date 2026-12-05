export type AppTab = 'overview' | 'companies' | 'compare' | 'settings';

export interface NavItemConfig {
  id: AppTab;
  label: string;
  icon: string;
}

export const NAV_ITEMS: readonly NavItemConfig[] = [
  { id: 'overview', label: 'ภาพรวม', icon: 'dashboard' },
  { id: 'companies', label: 'บริษัท', icon: 'business' },
  { id: 'compare', label: 'เปรียบเทียบ', icon: 'compare_arrows' },
  { id: 'settings', label: 'การตั้งค่า', icon: 'settings' },
] as const;
