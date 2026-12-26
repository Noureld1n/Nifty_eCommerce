import { AppearanceSettings } from '../AppearanceSettings';
import { ScreenFrame } from '../ScreenFrame';

export function CustomerAppearance() {
  return (
    <ScreenFrame
      title="Appearance"
      subtitle="Choose how Nifty looks on this device."
    >
      <AppearanceSettings />
    </ScreenFrame>
  );
}
