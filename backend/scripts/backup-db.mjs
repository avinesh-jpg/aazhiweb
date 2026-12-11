import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const MONGO_URI = process.env.BACKUP_MONGO_URI || process.env.MONGODB_URI;
if (!MONGO_URI) {
  console.error('❌ Missing BACKUP_MONGO_URI or MONGODB_URI environment variable.');
  process.exit(1);
}

async function backupDatabase() {
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const backupDir = path.resolve(__dirname, '..', '..', 'backups', `aazhi-db-${timestamp}`);
  fs.mkdirSync(backupDir, { recursive: true });

  console.log(`Connecting to MongoDB Atlas (aazhi)...`);
  const conn = await mongoose.createConnection(MONGO_URI, { serverSelectionTimeoutMS: 10000 }).asPromise();
  const db = conn.db;

  // Use BSON EJSON if available from mongoose/mongodb so ObjectIds and Dates are preserved losslessly
  const EJSON = mongoose.mongo.BSON?.EJSON || null;

  const collections = await db.listCollections().toArray();
  console.log(`Found ${collections.length} collections. Exporting to ${backupDir}...\n`);

  const summary = [];
  let totalDocs = 0;

  for (const colInfo of collections) {
    const colName = colInfo.name;
    const docs = await db.collection(colName).find({}).toArray();
    const filePath = path.join(backupDir, `${colName}.json`);

    const serialized = EJSON
      ? EJSON.stringify(docs, { relaxed: false }, 2)
      : JSON.stringify(docs, null, 2);

    fs.writeFileSync(filePath, serialized, 'utf8');
    const sizeKB = (fs.statSync(filePath).size / 1024).toFixed(1);
    totalDocs += docs.length;
    summary.push({ collection: colName, documents: docs.length, sizeKB: `${sizeKB} KB` });
    console.log(`✅ ${colName}: ${docs.length} documents (${sizeKB} KB)`);
  }

  // Write manifest file
  const manifest = {
    database: db.databaseName,
    createdAt: now.toISOString(),
    totalCollections: collections.length,
    totalDocuments: totalDocs,
    format: EJSON ? 'MongoDB Extended JSON (EJSON)' : 'JSON',
    collections: summary
  };
  fs.writeFileSync(path.join(backupDir, '_manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

  console.log(`\n🎉 Backup complete! ${totalDocs} total documents across ${collections.length} collections.`);
  console.log(`📁 Saved to: ${backupDir}`);

  await conn.close();
}

backupDatabase().catch((err) => {
  console.error('❌ Backup failed:', err);
  process.exit(1);
});
