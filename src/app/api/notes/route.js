import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Note from '@/models/Note';
import { verifyToken, getTokenFromRequest } from '@/lib/auth';

export async function GET(request) {
  try {
    const token = getTokenFromRequest(request);
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    const query = {};
    if (type) query.type = type;

    const notes = await Note.find(query).sort({ date: -1, createdAt: -1 });

    console.log(`✅ GET /api/notes - Found ${notes.length} notes`);
    return NextResponse.json(notes);
  } catch (error) {
    console.error('❌ GET /api/notes error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const token = getTokenFromRequest(request);
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const body = await request.json();
    console.log('📝 POST /api/notes - Received:', body);

    const { type, date, text } = body;

    if (!type || !date || !text) {
      return NextResponse.json(
        { error: 'Type, date and text are required' },
        { status: 400 }
      );
    }

    if (!['personal', 'professional'].includes(type)) {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }

    const note = await Note.create({
      type,
      date,
      text: text.trim(),
    });

    console.log('✅ Note created:', note._id);
    return NextResponse.json(note, { status: 201 });
  } catch (error) {
    console.error('❌ POST /api/notes error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}