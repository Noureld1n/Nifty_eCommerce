import { MenuList } from '../MenuList';
import { ScreenFrame } from '../ScreenFrame';

export function AdminMenu() {
  return (
    <ScreenFrame title="More" subtitle="Everything else you manage in the store.">
      <MenuList
        items={[
          { label: 'Promotions', href: '/admin/promotions' },
          { label: 'Procurement & stock', href: '/admin/procurement' },
          { label: 'Users', href: '/admin/users' },
          { label: 'Customer feedback', href: '/admin/feedback' },
          { label: 'Audit log', href: '/admin/audit-log' },
          { label: 'Appearance', href: '/admin/appearance' },
        ]}
      />
    </ScreenFrame>
  );
}
