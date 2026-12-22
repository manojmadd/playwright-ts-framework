/**
 * Per-environment URL map. All targets are public demo systems.
 * Select with ENV=dev|qa|prod (default qa); override any URL in .env.
 */
export const environments = {
  dev: {
    baseUrl: 'https://opensource-demo.orangehrmlive.com',
    apiUrl: 'https://restful-booker.herokuapp.com',
  },
  qa: {
    baseUrl: 'https://opensource-demo.orangehrmlive.com',
    apiUrl: 'https://restful-booker.herokuapp.com',
  },
  prod: {
    baseUrl: 'https://opensource-demo.orangehrmlive.com',
    apiUrl: 'https://restful-booker.herokuapp.com',
  },
} as const;

export type EnvName = keyof typeof environments;
