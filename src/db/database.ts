import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { logger } from '../logger';

// 1. Determine where the database file will live. 
// We are placing it in the root of the project directory.
const dbPath = path.resolve(__dirname, '../../settlements.db');

// 2. Initialize the database connection using Node 22's native SQLite.
// This requires NO external C++ bindings, perfectly solving the Mac M-series crash!
const db = new DatabaseSync(dbPath);

/**
 * Startup function to initialize the database tables.
 */
export function initDatabase() {
  logger.info('Initializing SQLite database...');

  // 3. Write our SQL statement to create the table if it doesn't already exist.
  // Let's break down this SQL command:
  // - CREATE TABLE IF NOT EXISTS: Only create the table if it doesn't exist yet, avoiding errors on restarts.
  // - settlements: The name of the table.
  // - bookingId TEXT PRIMARY KEY: The unique identifier for the booking. 
  //     In SQL, a PRIMARY KEY enforces uniqueness (no two rows can have the same bookingId) 
  //     and automatically creates an index for fast lookups.
  // - userId TEXT: Standard text column to store the user ID.
  // - finalAmountCents INTEGER: We store currency as integers (cents) to avoid floating-point math issues.
  // - status TEXT: To keep track of the settlement state (e.g., 'CAPTURED').
  const createTableSql = `
    CREATE TABLE IF NOT EXISTS settlements (
      bookingId TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      finalAmountCents INTEGER NOT NULL,
      status TEXT NOT NULL
    );
  `;

  // 4. Execute the query.
  // In `better-sqlite3`, we use `.exec()` for queries that don't return data (like CREATE TABLE).
  // We use `.prepare().run()` for INSERT/UPDATE/DELETE.
  // We use `.prepare().get()` or `.prepare().all()` for SELECT queries.
  db.exec(createTableSql);

  logger.info('Database initialized and settlements table verified.');
}

// Export the connected database instance so we can use it in our routes.
export default db;
