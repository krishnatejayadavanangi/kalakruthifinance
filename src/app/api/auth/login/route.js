import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { signToken } from '@/lib/auth';

export async function POST(request) {
  try {
    await connectDB();

    const body = await request.json();
    const { username, password } = body;

    // ✅ Validate inputs
    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }

    // ✅ Use native MongoDB driver to bypass mongoose model issues
    const db = mongoose.connection.db;
    const collection = db.collection('admins');

    // ✅ Find admin
    const admin = await collection.findOne({ username });
    console.log('👤 Found admin:', admin ? 'YES' : 'NO');

    if (!admin) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    console.log('🔐 Stored password:', admin.password);
    console.log('🔐 Password length:', admin.password.length);
    console.log('🔐 Starts with $2b$:', admin.password.startsWith('$2b$'));

    let isMatch = false;

    // ✅ Check if password is hashed or plain text
    if (admin.password.startsWith('$2b$') || admin.password.startsWith('$2a$')) {
      // Bcrypt hashed - compare normally
      isMatch = await bcrypt.compare(password, admin.password);
      console.log('🔍 Bcrypt compare result:', isMatch);
    } else {
      // Plain text - auto fix it in DB
      console.log('⚠️ Plain text password found - auto fixing...');

      if (admin.password === password) {
        // Password matches plain text - hash it and update
        const newHash = await bcrypt.hash(password, 10);
        await collection.updateOne(
          { username },
          { $set: { password: newHash, updatedAt: new Date() } }
        );
        console.log('✅ Password auto-fixed to bcrypt hash');
        isMatch = true;
      }
    }

    if (!isMatch) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // ✅ Sign token
    const token = signToken({
      id: admin._id,
      username: admin.username,
    });

    // ✅ Set cookie
    const response = NextResponse.json({
      message: 'Login successful',
      username: admin.username,
    });

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return response;

  } catch (error) {
    console.error('❌ Login error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}