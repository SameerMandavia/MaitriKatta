const STORAGE_KEY = 'mk_celebrated';

/** Whether this browser tab has already celebrated the order. */
export function wasCelebrated(orderNumber) {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === orderNumber;
  } catch {
    return false; // storage is switched off
  }
}

export function rememberCelebrated(orderNumber) {
  try {
    sessionStorage.setItem(STORAGE_KEY, orderNumber);
  } catch {
    // then it is celebrated again after a reload
  }
}
