const listeners = new Set();

export function onToast(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function showToast(message) {
  listeners.forEach(cb => cb(message));
}

export default { onToast, showToast };
