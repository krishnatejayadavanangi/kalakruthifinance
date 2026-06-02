import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Payment from '@/models/Payment';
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

    // Get the project values
    const amount    = Number(body.amount) || 0;
    const allowance = Number(body.allowance) || 0;
    const advance   = Number(body.advance) || 0;

    // Total comes from amount + allowance
    const totalAmount = amount + allowance;

    // Clean installments
    let installments = Array.isArray(body.installments) ? body.installments : [];
    installments = installments
      .filter(i => i && i.date && Number(i.amount) > 0)
      .map(i => ({
        amount: Number(i.amount) || 0,
        date:   new Date(i.date),
        note:   i.note || '',
      }));

    // ✅ Total Received = Advance + Sum of Installments
    const installmentsSum = installments.reduce((sum, i) => sum + (i.amount || 0), 0);
    const advancePaid = advance + installmentsSum;
    const remainingAmount = totalAmount - advancePaid;

    // Auto-set status
    let paymentStatus = body.paymentStatus || 'Pending';
    if (totalAmount > 0 && advancePaid >= totalAmount) {
      paymentStatus = 'Completed';
    }

    const payment = await Payment.findByIdAndUpdate(
      id,
      {
        amount,
        allowance,
        advance,
        totalAmount,
        advancePaid,
        remainingAmount,
        installments,
        paymentStatus,
      },
      { new: true }
    );

    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    return NextResponse.json(payment);
  } catch (error) {
    console.error('PUT payment error:', error);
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
    const payment = await Payment.findByIdAndDelete(id);

    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Payment deleted successfully' });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}