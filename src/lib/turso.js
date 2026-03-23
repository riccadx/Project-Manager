import { createClient } from '@libsql/client';

let turso = null;

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (url && authToken && url !== 'your_turso_url_here') {
  turso = createClient({ url, authToken });
}

export { turso };
