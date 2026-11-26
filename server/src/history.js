import mongoose from 'mongoose';
let useMongo = false;
const memory = [];
let Entry = null;
export async function initHistory() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.log('History: MONGO_URI not set, using in-memory history');
    return;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    Entry = mongoose.model(
      'QueryHistory',
      new mongoose.Schema(
        {
          question: String,
          sql: String,
          rowCount: Number,
          success: Boolean,
          error: String,
        },
        { timestamps: true }
      )
    );
    useMongo = true;
    console.log('History: connected to MongoDB');
  } catch (err) {
    console.warn(`History: MongoDB not reachable (${err.message}), using in-memory history`);
  }
}
export async function addHistory(entry) {
  if (useMongo) {
    await Entry.create(entry);
  } else {
    memory.unshift({ ...entry, _id: String(Date.now() + Math.random()), createdAt: new Date().toISOString() });
    if (memory.length > 50) memory.pop();
  }
}

export async function listHistory(limit = 20) {
  if (useMongo) return Entry.find().sort({ createdAt: -1 }).limit(limit).lean();
  return memory.slice(0, limit);
}

export async function clearHistory() {
  if (useMongo) await Entry.deleteMany({});
  else memory.length = 0;
}
