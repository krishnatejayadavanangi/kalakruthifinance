import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import CalendarEntry from '@/models/CalendarEntry';
import { verifyToken, getTokenFromRequest } from '@/lib/auth';

export async function GET(request) {
  try {
    const token = getTokenFromRequest(request);
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const entries = await CalendarEntry.find({}).sort({ eventDate: 1, createdAt: -1 });
    return NextResponse.json(entries);
  } catch (error) {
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
    const {
      clientName,
      phoneNumber = '',
      occasion,
      location = '',
      categoryType = 'Photo',
      amount = 0,
      eventDate,
      note = '',
    } = body;

    if (!clientName || !occasion || !eventDate) {
      return NextResponse.json(
        { error: 'Client name, occasion and event date are required' },
        { status: 400 }
      );
    }

    const entry = await CalendarEntry.create({
      clientName,
      phoneNumber,
      occasion,
      location,
      categoryType,
      amount: Number(amount) || 0,
      eventDate,
      note,
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}