
import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

export async function GET() {
  try {
    await connectDB();

    const db = mongoose.connection.db;
    const collection = db.collection('admins');

    // ✅ Step 1: See what is currently in DB
    const existing = await collection.find({}).toArray();
    console.log('📦 Current DB records:', JSON.stringify(existing));

    // ✅ Step 2: Delete everything
    await collection.deleteMany({});
    console.log('🗑️ Deleted all records');

    // ✅ Step 3: Generate hash
    const plainPassword = 'admin123';
    const hash = await bcrypt.hash(plainPassword, 10);
    console.log('🔐 Generated hash:', hash);

    // ✅ Step 4: Insert directly using native MongoDB driver
    const insertResult = await collection.insertOne({
      username: 'admin',
      password: hash,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log('✅ Inserted:', insertResult.insertedId);

    // ✅ Step 5: Read back and verify
    const saved = await collection.findOne({ username: 'admin' });
    console.log('📖 Saved record:', saved);

    const isValid = await bcrypt.compare(plainPassword, saved.password);
    console.log('✅ bcrypt verify result:', isValid);

    return NextResponse.json({
      success: true,
      before: existing,
      after: {
        id: saved._id,
        username: saved.username,
        password: saved.password,
        startsWithBcrypt: saved.password.startsWith('$2b$'),
        bcryptVerified: isValid,
      },
    });

  } catch (error) {
    console.error('❌ Fix error:', error);
    return NextResponse.json(
      { success: false, error: error.message, stack: error.stack },
      { status: 500 }
    );
  }
}