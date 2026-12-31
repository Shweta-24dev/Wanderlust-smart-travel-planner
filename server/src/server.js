
import app from './app.js';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';

connectDb()
  .then(() => {
    app.listen(env.port, '0.0.0.0', () => {
      console.log(`Wanderlust API running on port ${env.port}`);

      if (!env.useTransactions) {
        console.log(
          'Note: USE_TRANSACTIONS is off. Enable it with a replica set (Atlas has one) before going live.'
        );
      }
    });
  })
  .catch((err) => {
    console.error('Could not start the server:', err.message);
    process.exit(1);
  });
