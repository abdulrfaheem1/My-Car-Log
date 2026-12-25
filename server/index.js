import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import db from './db.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const secret = process.env.JWT_SECRET || 'local-development-secret';

app.use(express.json());
app.use(cookieParser());

function timestamp() {
  return new Date().toISOString();
}

app.use((req, res, next) => {
  const startedAt = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const status = res.statusCode;
    const level = status >= 500 ? 'ERROR' : status >= 400 ? 'WARN' : 'INFO';
    console.log(`[${timestamp()}] [${level}] ${req.method} ${req.originalUrl} ${status} ${durationMs.toFixed(1)}ms`);
  });
  next();
});

const authSchema = z.object({
  name: z.string().trim().min(1).optional(),
  email: z.string().trim().email(),
  password: z.string().min(8),
  carName: z.string().trim().min(1).optional(),
  registrationYear: z.string().trim().optional(),
  carColor: z.string().trim().optional()
});

function titleCase(value) {
  return value.toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase());
}

function appLog(level, message) {
  const stamp = new Date().toISOString();
  console.log(`[${stamp}] [${level}] ${message}`);
}

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

function cookieOptions() {
  return { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000 };
}
function signIn(res, user) {
  const token = jwt.sign({ sub: user.id }, secret, { expiresIn: '7d' });
  res.cookie('mycar_token', token, cookieOptions());
}
function requireAuth(req, res, next) {
  try {
    const token = req.cookies.mycar_token;
    if (!token) return res.status(401).json({ error: 'Please log in' });
    const payload = jwt.verify(token, secret);
    req.userId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
}
function ownedTab(tabId, userId) {
  return db.prepare('SELECT * FROM tabs WHERE id = ? AND user_id = ?').get(tabId, userId);
}
function ownedCard(cardId, userId) {
  return db.prepare(`
    SELECT cards.* FROM cards
    JOIN tabs ON tabs.id = cards.tab_id
    WHERE cards.id = ? AND tabs.user_id = ?
  `).get(cardId, userId);
}
function ownedField(fieldId, userId) {
  return db.prepare(`
    SELECT fields.* FROM fields
    JOIN cards ON cards.id = fields.card_id
    JOIN tabs ON tabs.id = cards.tab_id
    WHERE fields.id = ? AND tabs.user_id = ?
  `).get(fieldId, userId);
}
function nextPosition(table, where, value) {
  const row = db.prepare(`SELECT COALESCE(MAX(position), -1) + 1 AS position FROM ${table} ${where}`).get(value);
  return row.position;
}
function safeJson(res, status, body) {
  res.status(status).json(body);
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/auth/signup', authLimiter, (req, res) => {
  const parsed = authSchema.extend({
    name: z.string().trim().min(1),
    carName: z.string().trim().min(1)
  }).safeParse(req.body);
  if (!parsed.success) return safeJson(res, 400, { error: parsed.error.errors[0]?.message || 'Invalid details' });
  const { name, email, password, carName, registrationYear = '', carColor = '' } = parsed.data;
  const normalizedEmail = email.toLowerCase();
  try {
    const insert = db.prepare('INSERT INTO users (name, email, password_hash, car_name, registration_year, car_color) VALUES (?, ?, ?, ?, ?, ?)');
    const result = insert.run(
      titleCase(name),
      normalizedEmail,
      bcrypt.hashSync(password, 10),
      titleCase(carName),
      registrationYear,
      titleCase(carColor)
    );
    const user = db.prepare('SELECT id, name, email, car_name, registration_year, car_color FROM users WHERE id = ?').get(result.lastInsertRowid);

    const tabResult = db.prepare('INSERT INTO tabs (user_id, name, position) VALUES (?, ?, 0)').run(user.id, 'My car');
    const tabId = tabResult.lastInsertRowid;
    const starters = [
      ['Engine service', ['Date', 'Odometer', 'Service', 'Cost']],
      ['Fuel', ['Date', 'Closing Mileage', 'Litres', 'Cost']],
      ['Puncture', ['Date', 'Odometer', 'Tyre', 'Cost']],
      ['Oil change', ['Date', 'Odometer', 'Oil type', 'Cost']],
      ['Coolant', ['Date', 'Odometer', 'Level', 'Cost']]
    ];
    const cardInsert = db.prepare('INSERT INTO cards (tab_id, heading, position) VALUES (?, ?, ?)');
    const fieldInsert = db.prepare('INSERT INTO fields (card_id, label, type, value, position) VALUES (?, ?, ?, ?, ?)');
    starters.forEach(([heading, fields], cardIndex) => {
      const card = cardInsert.run(tabId, heading, cardIndex);
      fields.forEach((label, fieldIndex) => {
        const type = label === 'Date' ? 'date' : ['Odometer', 'Closing Mileage', 'Litres', 'Cost'].includes(label) ? 'number' : 'text';
        fieldInsert.run(card.lastInsertRowid, label, type, '', fieldIndex);
      });
    });
    signIn(res, user);
    appLog('INFO', `User signup completed userId=${user.id}`);
    res.status(201).json({ user });
  } catch (error) {
    if (String(error).includes('UNIQUE')) return safeJson(res, 409, { error: 'An account with this email already exists' });
    throw error;
  }
});

app.post('/api/auth/login', authLimiter, (req, res) => {
  const parsed = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return safeJson(res, 400, { error: 'Enter a valid email and password' });
  const email = parsed.data.email.trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(parsed.data.password, user.password_hash)) {
    return safeJson(res, 401, { error: 'Email or password is incorrect' });
  }
  signIn(res, user);
  appLog('INFO', `User login completed userId=${user.id}`);
  res.json({ user: { id: user.id, name: user.name, email: user.email, car_name: user.car_name, registration_year: user.registration_year, car_color: user.car_color } });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie('mycar_token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
  appLog('INFO', 'User logout completed');
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT id, name, email, car_name, registration_year, car_color FROM users WHERE id = ?').get(req.userId);
  if (!user) return safeJson(res, 401, { error: 'Please log in' });
  res.json({ user });
});

app.patch('/api/auth/profile', requireAuth, (req, res) => {
  const parsed = z.object({
    name: z.string().trim().min(1),
    carName: z.string().trim().min(1),
    registrationYear: z.string().trim().optional(),
    carColor: z.string().trim().optional()
  }).safeParse(req.body);
  if (!parsed.success) return safeJson(res, 400, { error: 'Enter a name and car' });
  db.prepare(`
    UPDATE users SET name = ?, car_name = ?, registration_year = ?, car_color = ?
    WHERE id = ?
  `).run(
    titleCase(parsed.data.name),
    titleCase(parsed.data.carName),
    parsed.data.registrationYear || '',
    titleCase(parsed.data.carColor || ''),
    req.userId
  );
  const user = db.prepare('SELECT id, name, email, car_name, registration_year, car_color FROM users WHERE id = ?').get(req.userId);
  appLog('INFO', `Profile updated userId=${req.userId} car="${user.car_name}" year="${user.registration_year || 'not set'}" color="${user.car_color || 'not set'}"`);
  res.json({ user });
});

app.patch('/api/auth/password', requireAuth, (req, res) => {
  const parsed = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8) }).safeParse(req.body);
  if (!parsed.success) return safeJson(res, 400, { error: 'Use at least 8 characters for the new password' });
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
  if (!user || !bcrypt.compareSync(parsed.data.currentPassword, user.password_hash)) {
    return safeJson(res, 400, { error: 'Current password is incorrect' });
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(parsed.data.newPassword, 10), req.userId);
  appLog('INFO', `Password changed userId=${req.userId}`);
  res.json({ ok: true });
});

app.get('/api/tabs', requireAuth, (req, res) => {
  res.json(db.prepare('SELECT * FROM tabs WHERE user_id = ? ORDER BY position, id').all(req.userId));
});
app.post('/api/tabs', requireAuth, (req, res) => {
  const parsed = z.object({ name: z.string().trim().min(1) }).safeParse(req.body);
  if (!parsed.success) return safeJson(res, 400, { error: 'Tab name is required' });
  try {
    const name = titleCase(parsed.data.name);
    const position = nextPosition('tabs', 'WHERE user_id = ?', req.userId);
    const result = db.prepare('INSERT INTO tabs (user_id, name, position) VALUES (?, ?, ?)').run(req.userId, name, position);
    res.status(201).json(db.prepare('SELECT * FROM tabs WHERE id = ?').get(result.lastInsertRowid));
  } catch (error) {
    if (String(error).includes('UNIQUE')) return safeJson(res, 409, { error: 'A tab with this name already exists' });
    throw error;
  }
});
app.patch('/api/tabs/:id', requireAuth, (req, res) => {
  const tab = ownedTab(req.params.id, req.userId);
  if (!tab) return safeJson(res, 404, { error: 'Tab not found' });
  const parsed = z.object({ name: z.string().trim().min(1) }).safeParse(req.body);
  if (!parsed.success) return safeJson(res, 400, { error: 'Tab name is required' });
  try {
    const name = titleCase(parsed.data.name);
    db.prepare('UPDATE tabs SET name = ? WHERE id = ?').run(name, tab.id);
    res.json(db.prepare('SELECT * FROM tabs WHERE id = ?').get(tab.id));
  } catch (error) {
    if (String(error).includes('UNIQUE')) return safeJson(res, 409, { error: 'A tab with this name already exists' });
    throw error;
  }
});
app.delete('/api/tabs/:id', requireAuth, (req, res) => {
  const tab = ownedTab(req.params.id, req.userId);
  if (!tab) return safeJson(res, 404, { error: 'Tab not found' });
  db.prepare('DELETE FROM tabs WHERE id = ?').run(tab.id);
  res.json({ ok: true });
});

app.get('/api/tabs/:tabId/cards', requireAuth, (req, res) => {
  const tab = ownedTab(req.params.tabId, req.userId);
  if (!tab) return safeJson(res, 404, { error: 'Tab not found' });
  const cards = db.prepare('SELECT * FROM cards WHERE tab_id = ? ORDER BY position, id').all(tab.id);
  const cardsWithFields = cards.map(card => ({
    ...card,
    fields: db.prepare('SELECT * FROM fields WHERE card_id = ? ORDER BY position, id').all(card.id)
  }));
  res.json(cardsWithFields);
});
app.post('/api/tabs/:tabId/cards', requireAuth, (req, res) => {
  const tab = ownedTab(req.params.tabId, req.userId);
  if (!tab) return safeJson(res, 404, { error: 'Tab not found' });
  const parsed = z.object({
    heading: z.string().trim().min(1),
    customCardId: z.number().int().positive().optional()
  }).safeParse(req.body);
  if (!parsed.success) return safeJson(res, 400, { error: 'Card heading is required' });
  const heading = titleCase(parsed.data.heading);
  const position = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS position FROM cards WHERE tab_id = ?').get(tab.id).position;
  let sourceCustomCardId = null;
  if (parsed.data.customCardId) {
    const template = db.prepare('SELECT * FROM custom_cards WHERE id = ? AND user_id = ?').get(parsed.data.customCardId, req.userId);
    if (template) {
      sourceCustomCardId = template.id;
    }
  }
  const result = db.prepare('INSERT INTO cards (tab_id, heading, position, source_custom_card_id) VALUES (?, ?, ?, ?)').run(tab.id, heading, position, sourceCustomCardId);
  const cardId = result.lastInsertRowid;
  if (sourceCustomCardId) {
    const templateFields = db.prepare('SELECT label, type FROM custom_fields WHERE custom_card_id = ? ORDER BY position, id').all(sourceCustomCardId);
    const fieldInsert = db.prepare('INSERT INTO fields (card_id, label, type, value, position) VALUES (?, ?, ?, ?, ?)');
    templateFields.forEach((field, index) => fieldInsert.run(cardId, field.label, field.type, '', index));
  }
  res.status(201).json({
    ...db.prepare('SELECT * FROM cards WHERE id = ?').get(cardId),
    fields: db.prepare('SELECT * FROM fields WHERE card_id = ? ORDER BY position, id').all(cardId)
  });
  appLog('INFO', `Card added userId=${req.userId} tabId=${tab.id} cardId=${cardId} heading="${heading}"`);
});
app.patch('/api/cards/:id', requireAuth, (req, res) => {
  const card = ownedCard(req.params.id, req.userId);
  if (!card) return safeJson(res, 404, { error: 'Card not found' });
  const parsed = z.object({ heading: z.string().trim().min(1) }).safeParse(req.body);
  if (!parsed.success) return safeJson(res, 400, { error: 'Card heading is required' });
  const heading = titleCase(parsed.data.heading);
  db.prepare('UPDATE cards SET heading = ? WHERE id = ?').run(heading, card.id);
  appLog('INFO', `Card renamed userId=${req.userId} cardId=${card.id} heading="${heading}"`);
  res.json({ ...db.prepare('SELECT * FROM cards WHERE id = ?').get(card.id), fields: db.prepare('SELECT * FROM fields WHERE card_id = ? ORDER BY position, id').all(card.id) });
});
app.delete('/api/cards/:id', requireAuth, (req, res) => {
  const card = ownedCard(req.params.id, req.userId);
  if (!card) return safeJson(res, 404, { error: 'Card not found' });
  db.prepare('DELETE FROM cards WHERE id = ?').run(card.id);
  appLog('INFO', `Card deleted userId=${req.userId} cardId=${card.id} heading="${card.heading}"`);
  res.json({ ok: true });
});

app.post('/api/cards/:cardId/fields', requireAuth, (req, res) => {
  const card = ownedCard(req.params.cardId, req.userId);
  if (!card) return safeJson(res, 404, { error: 'Card not found' });
  const parsed = z.object({ label: z.string().trim().min(1), type: z.enum(['text', 'number', 'date']), value: z.string().optional() }).safeParse(req.body);
  if (!parsed.success) return safeJson(res, 400, { error: 'Enter a label and field type' });
  const label = titleCase(parsed.data.label);
  const position = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS position FROM fields WHERE card_id = ?').get(card.id).position;
  const result = db.prepare('INSERT INTO fields (card_id, label, type, value, position) VALUES (?, ?, ?, ?, ?)').run(card.id, label, parsed.data.type, parsed.data.value || '', position);
  appLog('INFO', `Field added userId=${req.userId} cardId=${card.id} fieldId=${result.lastInsertRowid} label="${label}" type="${parsed.data.type}"`);
  res.status(201).json(db.prepare('SELECT * FROM fields WHERE id = ?').get(result.lastInsertRowid));
});
app.patch('/api/fields/:id', requireAuth, (req, res) => {
  const field = ownedField(req.params.id, req.userId);
  if (!field) return safeJson(res, 404, { error: 'Field not found' });
  const parsed = z.object({ label: z.string().trim().optional(), type: z.enum(['text', 'number', 'date']).optional(), value: z.string().optional() }).safeParse(req.body);
  if (!parsed.success) return safeJson(res, 400, { error: 'Invalid field details' });
  const next = {
    label: parsed.data.label ? titleCase(parsed.data.label) : field.label,
    type: parsed.data.type ?? field.type,
    value: parsed.data.value ?? field.value
  };
  db.prepare('UPDATE fields SET label = ?, type = ?, value = ? WHERE id = ?').run(next.label, next.type, next.value, field.id);
  appLog('INFO', `Field updated userId=${req.userId} fieldId=${field.id} label="${next.label}" type="${next.type}"`);
  res.json(db.prepare('SELECT * FROM fields WHERE id = ?').get(field.id));
});
app.delete('/api/fields/:id', requireAuth, (req, res) => {
  const field = ownedField(req.params.id, req.userId);
  if (!field) return safeJson(res, 404, { error: 'Field not found' });
  db.prepare('DELETE FROM fields WHERE id = ?').run(field.id);
  appLog('INFO', `Field deleted userId=${req.userId} fieldId=${field.id} label="${field.label}"`);
  res.json({ ok: true, field });
});

app.get('/api/custom-cards', requireAuth, (req, res) => {
  const cards = db.prepare('SELECT * FROM custom_cards WHERE user_id = ? ORDER BY position, id').all(req.userId);
  res.json(cards.map(card => ({
    ...card,
    fields: db.prepare('SELECT * FROM custom_fields WHERE custom_card_id = ? ORDER BY position, id').all(card.id)
  })));
});

app.post('/api/custom-cards', requireAuth, (req, res) => {
  const parsed = z.object({
    heading: z.string().trim().min(1),
    fields: z.array(z.object({ label: z.string().trim().min(1), type: z.enum(['text', 'number', 'date']) })).default([])
  }).safeParse(req.body);
  if (!parsed.success) return safeJson(res, 400, { error: 'Enter a card heading and fields' });
  try {
    const heading = titleCase(parsed.data.heading);
    const position = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS position FROM custom_cards WHERE user_id = ?').get(req.userId).position;
    const result = db.prepare('INSERT INTO custom_cards (user_id, heading, position) VALUES (?, ?, ?)').run(req.userId, heading, position);
    const customCardId = result.lastInsertRowid;
    const fieldInsert = db.prepare('INSERT INTO custom_fields (custom_card_id, label, type, position) VALUES (?, ?, ?, ?)');
    parsed.data.fields.forEach((field, index) => fieldInsert.run(customCardId, titleCase(field.label), field.type, index));
    res.status(201).json({
      ...db.prepare('SELECT * FROM custom_cards WHERE id = ?').get(customCardId),
      fields: db.prepare('SELECT * FROM custom_fields WHERE custom_card_id = ? ORDER BY position, id').all(customCardId)
    });
  } catch (error) {
    if (String(error).includes('UNIQUE')) return safeJson(res, 409, { error: 'This card is already in your custom card inventory' });
    throw error;
  }
});

app.delete('/api/custom-cards/:id/inventory', requireAuth, (req, res) => {
  const card = db.prepare('SELECT * FROM custom_cards WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!card) return safeJson(res, 404, { error: 'Custom card not found' });
  db.prepare('DELETE FROM custom_cards WHERE id = ?').run(card.id);
  res.json({ ok: true, deletedEverywhere: false });
});

app.delete('/api/custom-cards/:id', requireAuth, (req, res) => {
  const card = db.prepare('SELECT * FROM custom_cards WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!card) return safeJson(res, 404, { error: 'Custom card not found' });
  db.prepare(`
    DELETE FROM cards
    WHERE source_custom_card_id = ?
      AND tab_id IN (SELECT id FROM tabs WHERE user_id = ?)
  `).run(card.id, req.userId);
  db.prepare('DELETE FROM custom_cards WHERE id = ?').run(card.id);
  res.json({ ok: true, deletedEverywhere: true });
});

app.use((err, _req, res, _next) => {
  console.error(`[${timestamp()}] [ERROR] Unhandled server error`, err);
  res.status(500).json({ error: 'Something went wrong' });
});

app.listen(port, () => {
  console.log(`[${timestamp()}] [INFO] MyCar Log server listening on http://localhost:${port}`);
  console.log(`[${timestamp()}] [INFO] Environment: ${process.env.NODE_ENV || 'development'}`);
});
