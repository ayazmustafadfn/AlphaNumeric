import * as Haptics from 'expo-haptics';

// Hafif, hata yutan haptik yardımcıları (web/desteklemeyen cihazda sessizce geçer)
export const tapLight = () => Haptics.selectionAsync().catch(() => {});
export const tapMedium = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
export const notifySuccess = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
export const notifyWarning = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
export const notifyError = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
