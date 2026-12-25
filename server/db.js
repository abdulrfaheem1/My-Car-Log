import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const db = new Database(path.join(here, 'mycar.db'));
db.pragma('foreign_keys = ON');
console.log(`[DB] SQLite database ready: ${path.join(here, 'mycar.db')}`);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    car_name TEXT NOT NULL DEFAULT '',
    registration_year TEXT NOT NULL DEFAULT '',
    car_color TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS tabs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, name),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tab_id INTEGER NOT NULL,
    heading TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(tab_id) REFERENCES tabs(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS fields (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id INTEGER NOT NULL,
    label TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('text','number','date')),
    value TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY(card_id) REFERENCES cards(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS custom_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    heading TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, heading),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS custom_fields (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    custom_card_id INTEGER NOT NULL,
    label TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('text','number','date')),
    position INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY(custom_card_id) REFERENCES custom_cards(id) ON DELETE CASCADE
  );
`);

const userColumns = db.prepare('PRAGMA table_info(users)').all();
if (!userColumns.some(column => column.name === 'car_name')) db.exec('ALTER TABLE users ADD COLUMN car_name TEXT NOT NULL DEFAULT ""');
if (!userColumns.some(column => column.name === 'registration_year')) db.exec('ALTER TABLE users ADD COLUMN registration_year TEXT NOT NULL DEFAULT ""');
if (!userColumns.some(column => column.name === 'car_color')) db.exec('ALTER TABLE users ADD COLUMN car_color TEXT NOT NULL DEFAULT ""');

const cardColumns = db.prepare('PRAGMA table_info(cards)').all();
if (!cardColumns.some(column => column.name === 'source_custom_card_id')) {
  db.exec('ALTER TABLE cards ADD COLUMN source_custom_card_id INTEGER');
}

const fuelCards = db.prepare("SELECT id, position FROM cards WHERE heading = 'Fuel'").all();
const fieldInsert = db.prepare('INSERT INTO fields (card_id, label, type, value, position) VALUES (?, ?, ?, ?, ?)');
for (const card of fuelCards) {
  const fields = db.prepare('SELECT label, position FROM fields WHERE card_id = ?').all(card.id);
  if (!fields.some(field => field.label === 'Closing Mileage')) {
    const position = fields.reduce((max, field) => Math.max(max, field.position), -1) + 1;
    fieldInsert.run(card.id, 'Closing Mileage', 'number', '', position);
  }
  if (!fields.some(field => field.label === 'Litres')) {
    const position = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS position FROM fields WHERE card_id = ?').get(card.id).position;
    fieldInsert.run(card.id, 'Litres', 'number', '', position);
  }
}

export default db;
