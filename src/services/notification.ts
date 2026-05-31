/**
 * Web Auditory Alerts and Browser Notification Service
 */

// Simple self-contained synthesizer using Web Audio API
export function playChimeSound() {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    // Play an elegant 2-node chime sound (G5 -> C6)
    const now = ctx.currentTime;
    
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(783.99, now); // G5
    osc1.frequency.exponentialRampToValueAtTime(1046.50, now + 0.15); // C6
    
    gain1.gain.setValueAtTime(0.15, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.6);
  } catch (e) {
    console.warn("Could not play synthesized audio notification chime due to user-interaction rules", e);
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) {
    console.warn("This browser does not support browser text notification alerts");
    return false;
  }
  
  if (Notification.permission === "granted") {
    return true;
  }
  
  if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  }
  
  return false;
}

export function showBrowserNotification(title: string, body: string, playAudio = true) {
  if (playAudio) {
    playChimeSound();
  }

  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, {
        body,
        icon: "/favicon.ico",
        requireInteraction: false
      });
      return;
    } catch (e) {
      console.warn("Safe fallback for notification trigger in constrained browser tab context", e);
    }
  }

  // Fallback log or handled via state in App.tsx for in-app toast overlays
  console.log(`[Notification Service Alert]: ${title} - ${body}`);
}
