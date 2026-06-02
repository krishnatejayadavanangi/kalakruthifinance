import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Payment from '@/models/Payment';
import Event from '@/models/Event';
import { verifyToken, getTokenFromRequest } from '@/lib/auth';

export async function GET(request) {
  try {
    const token = getTokenFromRequest(request);
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';

    const query = {};
    if (search) query.customerName = { $regex: search, $options: 'i' };
    if (status) query.paymentStatus = status;

    const payments = await Payment.find(query).sort({ createdAt: -1 });

    // Auto-sync amount, allowance, advance, phone from linked Event
    const updatedPayments = await Promise.all(
      payments.map(async (p) => {
        if (p.eventId) {
          const event = await Event.findById(p.eventId);
          if (event) {
            let changed = false;

            // Sync phone if missing
            if (!p.phoneNumber && event.mobileNumber) {
              p.phoneNumber = event.mobileNumber;
              changed = true;
            }

            // Sync amount, allowance, advance from event if not set
            // (Only sync if Payment was created BEFORE these fields existed)
            if ((p.amount === 0 || p.amount == null) && event.amount > 0) {
              p.amount = event.amount;
              changed = true;
            }
            if ((p.allowance === 0 || p.allowance == null) && event.allowance > 0) {
              p.allowance = event.allowance;
              changed = true;
            }
            if ((p.advance === 0 || p.advance == null) && event.advance > 0) {
              p.advance = event.advance;
              changed = true;
            }

            // Recalculate totals
            if (changed) {
              const baseTotal = (p.amount || 0) + (p.allowance || 0);
              const instSum = (p.installments || []).reduce(
                (sum, i) => sum + (i.amount || 0), 0
              );
              p.totalAmount = baseTotal;
              p.advancePaid = (p.advance || 0) + instSum;
              p.remainingAmount = baseTotal - p.advancePaid;

              if (baseTotal > 0 && p.advancePaid >= baseTotal) {
                p.paymentStatus = 'Completed';
              }

              await p.save();
            }
          }
        }
        return p;
      })
    );

    return NextResponse.json(updatedPayments);
  } catch (error) {
    console.error('GET payments error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}