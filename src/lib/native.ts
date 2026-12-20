import { Capacitor } from '@capacitor/core';

export const isNative = Capacitor.isNativePlatform();

export async function tap(kind: 'light' | 'medium' | 'success' = 'light') {
  try {
    if (isNative) {
      const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
      if (kind === 'success') await Haptics.notification({ type: NotificationType.Success });
      else await Haptics.impact({ style: kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light });
    } else if ('vibrate' in navigator) {
      navigator.vibrate(kind === 'success' ? [12, 40, 12] : kind === 'medium' ? 18 : 8);
    }
  } catch { /* haptics unavailable */ }
}

let wakeLock: WakeLockSentinel | null = null;
export async function keepAwake(on: boolean) {
  try {
    if (on && 'wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* not supported */ }
}

const REST_ID = 9001;
export async function scheduleRestEnd(seconds: number) {
  if (!isNative) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      const r = await LocalNotifications.requestPermissions();
      if (r.display !== 'granted') return;
    }
    await LocalNotifications.cancel({ notifications: [{ id: REST_ID }] });
    await LocalNotifications.schedule({
      notifications: [{ id: REST_ID, title: 'Istirahat selesai', body: 'Lanjut ke set berikutnya.', schedule: { at: new Date(Date.now() + seconds * 1000) } }],
    });
  } catch { /* ignore */ }
}
export async function cancelRestEnd() {
  if (!isNative) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.cancel({ notifications: [{ id: REST_ID }] });
  } catch { /* ignore */ }
}

export async function setMealReminders(on: boolean, times: string[]) {
  if (!isNative) return false;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const ids = times.map((_, i) => 9100 + i);
    await LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) });
    if (!on) return true;
    const r = await LocalNotifications.requestPermissions();
    if (r.display !== 'granted') return false;
    await LocalNotifications.schedule({
      notifications: times.map((t, i) => {
        const [hour, minute] = t.split('.').map(Number);
        return { id: ids[i], title: 'Waktunya makan', body: 'Centang menu di tab Nutrisi setelah makan.', schedule: { on: { hour, minute }, repeats: true } };
      }),
    });
    return true;
  } catch { return false; }
}

export async function onBackButton(handler: () => boolean) {
  if (!isNative) return () => {};
  const { App } = await import('@capacitor/app');
  const sub = await App.addListener('backButton', () => { if (!handler()) App.minimizeApp(); });
  return () => sub.remove();
}

export function download(filename: string, text: string, type = 'application/json') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function share(text: string, title: string) {
  try {
    if (navigator.share) { await navigator.share({ title, text }); return true; }
    await navigator.clipboard.writeText(text); return true;
  } catch { return false; }
}
