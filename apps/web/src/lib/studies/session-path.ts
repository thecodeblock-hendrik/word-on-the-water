/** A study session page: it has its own controls at the foot, so nothing else may sit there. */
export const isSessionPath = (path: string) => /^\/studies\/[^/]+\/./.test(path);
