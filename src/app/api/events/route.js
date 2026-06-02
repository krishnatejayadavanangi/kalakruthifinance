import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Event from '@/models/Event';
import Payment from '@/models/Payment';
import { verifyToken, getTokenFromRequest } from '@/lib/auth';

export async function GET(request) {
  try {
    const token = getTokenFromRequest(request);
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await connectDB();

    const { searchParams } = new URL(request.url);
    const search   = searchParams.get('search')   || '';
    const occasion = searchParams.get('occasion') || '';
    const date     = searchParams.get('date')     || '';

    const query = {};
    if (search) {
      query.$or = [
        { clientName:    { $regex: search, $options: 'i' } },
        { mobileNumber:  { $regex: search, $options: 'i' } },
        { eventLocation: { $regex: search, $options: 'i' } },
      ];
    }
    if (occasion) query.occasionType = occasion;
    if (date) {
      const startDate = new Date(date);
      const endDate   = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query.eventDate = { $gte: startDate, $lt: endDate };
    }

    const events = await Event.find(query).sort({ createdAt: -1, _id: -1 });
    return NextResponse.json(events);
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
    const eventData = {
      clientName:         body.clientName,
      mobileNumber:       body.mobileNumber,
      occasionType:       body.occasionType,
      eventDate:          body.eventDate,
      eventLocation:      body.eventLocation,
      albumSheets:        Number(body.albumSheets)        || 0,
      albumType:          body.albumType                  || 'Photo Sheet',
      videoCoverageHours: Number(body.videoCoverageHours) || 0,
      amount:             Number(body.amount)             || 0,
      allowance:          Number(body.allowance)          || 0,
      advance:            Number(body.advance)            || 0,
      note:               body.note                       || '',
      isUrgent:           Boolean(body.isUrgent),
      sheetStatus:        body.sheetStatus                || 'Pending',
      videoStatus:        body.videoStatus                || 'Pending',
      status:             body.status                     || 'Pending',
    };

    const event = await Event.create(eventData);

    const totalAmount = eventData.amount + eventData.allowance;
    const advancePaid = eventData.advance;

    await Payment.create({
      eventId:         event._id,
      customerName:    event.clientName,
      phoneNumber:     event.mobileNumber || '',
      occasion:        event.occasionType,
      totalAmount:     totalAmount,
      advancePaid:     advancePaid,
      remainingAmount: totalAmount - advancePaid,
      paymentStatus:   advancePaid >= totalAmount && totalAmount > 0 ? 'Completed' : 'Pending',
    });

    return NextResponse.json(event, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}