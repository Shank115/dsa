// Small wrappers so a missing vibration motor / unsupported browser never throws.
import * as Haptics from 'expo-haptics';

export const tapHaptic = () => Haptics.selectionAsync().catch(() => {});
export const nextHaptic = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
export const successHaptic = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
