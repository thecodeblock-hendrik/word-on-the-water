/** A study session page: it has its own controls at the foot, so nothing else may sit there. */
export const isSessionPath = (path: string) => /^\/studies\/[^/]+\/./.test(path);

/** A study's home page, which has its own "Add to Home Screen" card on iPhone and iPad. */
export const isStudyHome = (path: string) => /^\/studies\/[^/]+$/.test(path);
