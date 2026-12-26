import { AppearanceSettings } from '../AppearanceSettings';
import { ScreenFrame } from '../ScreenFrame';

export function AdminAppearance() {
  return (
    <ScreenFrame
      title="Appearance"
      subtitle="Choose how the admin app looks on this device."
    >
      <AppearanceSettings />
    </ScreenFrame>
  );
}