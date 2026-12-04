/**
 * iOS/iPadOS or desktop Safari before 16: canvas drawImage of a playing
 * <video> stays black there (seen on the living-room iPad, iOS 15).
 * iPadOS in desktop mode sends a Mac UA with "Version/15.x Safari".
 */
export function gammelWebKit(ua: string): boolean {
  if (/CriOS|FxiOS|EdgiOS/.test(ua)) {
    const os = ua.match(/OS (\d+)_/);
    return !!os && Number(os[1]) < 16;
  }
  const ios = ua.match(/(?:iPhone|iPad|iPod).*? OS (\d+)_/);
  if (ios) return Number(ios[1]) < 16;
  if (/Chrome|Chromium|Edg\//.test(ua)) return false;
  const safari = ua.match(/Version\/(\d+)[.\d]* (?:Mobile\/\S+ )?Safari/);
  return !!safari && Number(safari[1]) < 16;
}
