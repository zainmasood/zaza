import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'welcome-hub.db');
const db = new Database(dbPath);

console.log('--- USERS ---');
const users = db.prepare('SELECT id, email FROM users').all();
console.log(JSON.stringify(users, null, 2));

console.log('--- PROFILES ---');
const profiles = db.prepare('SELECT id, full_name, role_override FROM profiles').all();
console.log(JSON.stringify(profiles, null, 2));

console.log('--- USER ROLES ---');
const roles = db.prepare('SELECT id, user_id, role FROM user_roles').all();
console.log(JSON.stringify(roles, null, 2));
