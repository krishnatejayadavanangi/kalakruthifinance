import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Event from '@/models/Event';
import Payment from '@/models/Payment';
import { verifyToken, getTokenFromRequest } from '@/lib/auth';

export async function GET(request, { params }) {
  try {
    const token = getTokenFromRequest(request);
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await connectDB();
    const { id } = await params;
    const event = await Event.findById(id);
    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    return NextResponse.json(event);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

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
      clientName:          body.clientName,
      mobileNumber:        body.mobileNumber,
      occasionType:        body.occasionType,
      eventDate:           body.eventDate,
      eventLocation:       body.eventLocation,
      albumSheets:         Number(body.albumSheets)         || 0,
      albumType:           body.albumType                   || 'Photo Sheet',
      videoCoverageHours:  Number(body.videoCoverageHours)  || 0,
      amount:              Number(body.amount)              || 0,
      allowance:           Number(body.allowance)           || 0,
      advance:             Number(body.advance)             || 0,
      note:                body.note                        || '',
      isUrgent:            Boolean(body.isUrgent),
      sheetStatus:         body.sheetStatus                 || 'Pending',
      videoStatus:         body.videoStatus                 || 'Pending',
      status:              body.status                      || 'Pending',
    };

    const event = await Event.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    await Payment.findOneAndUpdate(
      { eventId: id },
      {
        customerName: event.clientName,
        phoneNumber:  event.mobileNumber || '',
        occasion:     event.occasionType,
      }
    );

    return NextResponse.json(event);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const token = getTokenFromRequest(request);
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await connectDB();
    const { id } = await params;
    const body = await request.json();

    // ✅ Allow sheetStatus & videoStatus updates
    const allowedFields = ['status', 'sheetStatus', 'videoStatus', 'isUrgent', 'note'];
    const updateData = {};
    for (const key of allowedFields) {
      if (body[key] !== undefined) updateData[key] = body[key];
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
    }

    const event = await Event.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    return NextResponse.json(event);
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
    const event = await Event.findByIdAndDelete(id);
    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    await Payment.findOneAndDelete({ eventId: id });
    return NextResponse.json({ message: 'Event deleted successfully' });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}