import { initializeDatabase, db } from './db/database.js';

console.log('🔄 دەستکردن بە پشکنین و دامەزراندنی داتابەیس...');
initializeDatabase();

// پشکنینی خشتەکان
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
console.log('📋 خشتە دروستکراوەکان:', tables.map((t: any) => t.name));

// پشکنینی پۆلێنەکان
const categories = db.prepare("SELECT * FROM categories").all();
console.log(`📦 ژمارەی پۆلێنە زیادکراوەکان: ${categories.length}`);

// پشکنینی ئەدمین
const admin = db.prepare("SELECT id, name, username, role FROM users WHERE username = 'admin'").get();
console.log('👤 بەکارهێنەری سەرەکی (Admin):', admin);

// پشکنینی لۆگی ئەرشیف
const logs = db.prepare("SELECT * FROM audit_logs").all();
console.log(`📜 ژمارەی لۆگە تۆمارکراوەکان لە ئەرشیف: ${logs.length}`);
console.log('یەکەم تۆماری ئەرشیف:', logs[0]);

console.log('✨ تاقیکردنەوەی قۆناغی ١ بە تەواوی سەرکەوتوو بوو!');
