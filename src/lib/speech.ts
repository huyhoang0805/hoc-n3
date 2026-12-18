// Đọc tiếng Nhật bằng giọng có sẵn của trình duyệt (Web Speech API, miễn phí, không cần mạng
// trên macOS/iOS). Dữ liệu khoá học có đường dẫn audio gốc nhưng file đó cần đăng nhập Dungmori.

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speakJa(text: string) {
  if (!canSpeak || !text) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ja-JP';
  u.rate = 0.9;
  const voice = window.speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('ja'));
  if (voice) u.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

/** Đọc một thẻ: ưu tiên cách đọc kana (đọc chuẩn hơn chữ Hán). */
export function speakCard(card: { reading?: string; front: string }) {
  speakJa(card.reading || card.front);
}
