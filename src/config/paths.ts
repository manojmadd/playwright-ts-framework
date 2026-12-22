import path from 'node:path';

/** Git-ignored location of the saved login session (see .gitignore: playwright/.auth/). */
export const STORAGE_STATE = path.resolve(process.cwd(), 'playwright/.auth/user.json');
