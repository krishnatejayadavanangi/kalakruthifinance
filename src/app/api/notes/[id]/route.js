import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Note from '@/models/Note';
import { verifyToken, getTokenFromRequest } from '@/lib/auth';

export async function PUT(request, { params }) {
  try {
    const token = getTokenFromRequest(request);
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { id } = await params;
    const body = await request.json();
    console.log('📝 PUT /api/notes/' + id, body);

    const updateData = {};
    if (body.date !== undefined) updateData.date = body.date;
    if (body.text !== undefined) updateData.text = body.text.trim();

    const updated = await Note.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    console.log('✅ Note updated:', updated._id);
    return NextResponse.json(updated);
  } catch (error) {
    console.error('❌ PUT /api/notes error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const token = getTokenFromRequest(request);
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { id } = await params;
    const deleted = await Note.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    console.log('✅ Note deleted:', id);
    return NextResponse.json({ message: 'Note deleted successfully' });
  } catch (error) {
    console.error('❌ DELETE /api/notes error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}