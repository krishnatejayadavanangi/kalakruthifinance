import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import CalendarEntry from '@/models/CalendarEntry';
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

    const updateData = {
      clientName:   body.clientName,
      phoneNumber:  body.phoneNumber  || '',
      occasion:     body.occasion,
      location:     body.location     || '',
      categoryType: body.categoryType || 'Photo',
      amount:       Number(body.amount) || 0,
      eventDate:    body.eventDate,
      note:         body.note         || '',
    };

    const updated = await CalendarEntry.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error) {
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
    const deleted = await CalendarEntry.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Entry deleted successfully' });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}