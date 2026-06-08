import { parseAppDate } from '@/lib/constants';

const STORAGE_KEY = 'devsync_chat_notifications';

let audioCtx = null;

export function isChatNotificationEnabled() {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem(STORAGE_KEY) !== 'off';
}

export function setChatNotificationEnabled(enabled) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
}

export async function unlockChatNotificationAudio() {
  if (typeof window === 'undefined') return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
}

function playTone(ctx, master, start, freq, duration, peak = 0.85) {
  const gain = ctx.createGain();
  gain.connect(master);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
  gain.gain.setValueAtTime(peak, start + duration * 0.55);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, start);
  osc.connect(gain);
  osc.start(start);
  osc.stop(start + duration + 0.03);

  const harmonic = ctx.createOscillator();
  const harmGain = ctx.createGain();
  harmonic.type = 'sine';
  harmonic.frequency.setValueAtTime(freq * 2, start);
  harmGain.gain.setValueAtTime(0.35, start);
  harmGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.75);
  harmonic.connect(harmGain);
  harmGain.connect(master);
  harmonic.start(start);
  harmonic.stop(start + duration + 0.03);
}

export function playChatNotificationSound() {
  if (typeof window === 'undefined' || !isChatNotificationEnabled()) return;

  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;

    const ctx = audioCtx || new Ctx();
    if (ctx.state === 'suspended') ctx.resume();

    const t = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.75;
    master.connect(ctx.destination);

    // 上昇3音（ポーン・ポーン・ポーン）でメッセージ着信を明確に
    const notes = [
      { freq: 587.33, at: 0, dur: 0.2 },
      { freq: 783.99, at: 0.22, dur: 0.2 },
      { freq: 987.77, at: 0.44, dur: 0.38 },
    ];
    notes.forEach(({ freq, at, dur }) => playTone(ctx, master, t + at, freq, dur));

    audioCtx = ctx;
  } catch {
    // autoplay 制限などは無視
  }
}

export function getLatestCommentTimestamp(comments) {
  if (!comments?.length) return 0;
  return comments.reduce((max, c) => {
    const ts = parseAppDate(c.created_at)?.getTime() || 0;
    return ts > max ? ts : max;
  }, 0);
}

export function hasNewCommentsFromOthers(comments, readerName, sinceTs) {
  if (!comments?.length || !readerName) return false;
  return comments.some((c) => {
    if (c.author_name === readerName) return false;
    const ts = parseAppDate(c.created_at)?.getTime() || 0;
    return ts > sinceTs;
  });
}
