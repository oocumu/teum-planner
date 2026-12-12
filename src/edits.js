// 정리 결과 확인·수정 화면용 순수 함수 (브라우저·Node 공용, 의존성 없음)
const OFFSET_MS = 9 * 3600000; // Asia/Seoul
export const FIELDS = ['title', 'type', 'start', 'deadline', 'durationMin', 'priority'];

// ISO → <input type="datetime-local"> 값 (KST)
export function toLocalInput(iso) {
  if (!iso) return '';
  return new Date(Date.parse(iso) + OFFSET_MS).toISOString().slice(0, 16);
}

// <input type="datetime-local"> 값 (KST) → ISO
export function fromLocalInput(value) {
  if (!value) return null;
  const ms = Date.parse(`${value}:00Z`) - OFFSET_MS;
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

// 사용자가 바꾼 필드 목록 — item_edited 이벤트(M2)의 입력
export function diffFields(original, edited) {
  return FIELDS.filter((f) => (original[f] ?? null) !== (edited[f] ?? null));
}
