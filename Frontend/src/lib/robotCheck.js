const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading;

const failed = () => new Error('We could not check that you are not a robot. Please try again.');

function loadTurnstile() {
  loading ??= new Promise((resolve, reject) => {
    const script = Object.assign(document.createElement('script'), { src: SCRIPT, async: true });
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => {
      script.remove();
      loading = undefined; // so that the next try loads it again
      reject(failed());
    };
    document.head.append(script);
  });
  return loading;
}

/**
 * Proves to Cloudflare that this is not a script, and resolves with a token that works once. Most visitors see nothing;
 * the others get a box to tick in `place`.
 */
export async function robotCheck(place, siteKey) {
  const turnstile = await loadTurnstile();
  let id;
  try {
    return await new Promise((resolve, reject) => {
      const fail = () => {
        reject(failed());
        return true; // tells Turnstile that we show the error
      };
      id = turnstile.render(place, {
        sitekey: siteKey, appearance: 'interaction-only', theme: 'light', size: 'flexible', retry: 'never',
        callback: resolve, 'error-callback': fail, 'timeout-callback': fail, 'unsupported-callback': fail,
      });
    });
  } finally {
    if (id) turnstile.remove(id);
  }
}
