// PostHog 캡처 API(/i/v0/e/)로 이벤트 전송. 키가 없으면 아무것도 보내지 않는다.
const cfg = window.TEUM_CONFIG ?? {};

function distinctId() {
  try {
    let id = localStorage.getItem('teum_id');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('teum_id', id);
    }
    return id;
  } catch {
    return 'anonymous';
  }
}

export function track(event, properties = {}) {
  if (!cfg.posthogKey) return;
  fetch(`${cfg.posthogHost}/i/v0/e/`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ api_key: cfg.posthogKey, event, distinct_id: distinctId(), properties }),
    keepalive: true,
  }).catch(() => {});
}
