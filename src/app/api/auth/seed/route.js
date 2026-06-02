import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Admin from '@/models/Admin';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

export async function GET() {
  try {
    await connectDB();

    // ✅ Step 1: Force delete ALL admin records
    const deleteResult = await Admin.deleteMany({});
    console.log('🗑️ Deleted records:', deleteResult.deletedCount);

    // ✅ Step 2: Hash the password
    const plainPassword = 'admin123';
    const hashedPassword = await bcrypt.hash(plainPassword, 12);
    console.log('🔐 Generated hash:', hashedPassword);

    // ✅ Step 3: Create new admin with hashed password
    const newAdmin = await Admin.create({
      username: 'admin',
      password: hashedPassword,
    });
    console.log('✅ Created admin:', newAdmin._id);

    // ✅ Step 4: Read back from DB and verify
    const savedAdmin = await Admin.findById(newAdmin._id);
    const bcryptVerified = await bcrypt.compare(plainPassword, savedAdmin.password);

    return NextResponse.json({
      success: true,
      debug: {
        deleted: deleteResult.deletedCount,
        created: newAdmin._id,
        storedHash: savedAdmin.password,
        startsWithBcrypt: savedAdmin.password.startsWith('$2b$'),
        bcryptVerified: bcryptVerified,
      },
    });

  } catch (error) {
    console.error('❌ Seed error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}