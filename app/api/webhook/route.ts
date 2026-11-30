import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseServer = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface WebhookPayload {
  orderId?: string;
  status?: 'paid' | 'failed' | 'pending';
}

export async function POST(req: NextRequest) {
  try {
    const payload: WebhookPayload = await req.json();
    const { orderId, status } = payload;

    if (!orderId || !status) {
      return NextResponse.json(
        { error: 'بيانات الـ Webhook غير مكتملة.' },
        { status: 400 }
      );
    }

    const mappedStatus =
      status === 'paid' ? 'paid' : status === 'failed' ? 'failed' : 'pending';

    const { data: updatedOrder, error } = await supabaseServer
      .from('orders')
      .update({ payment_status: mappedStatus })
      .eq('id', orderId)
      .select('id, payment_status')
      .single();

    if (error || !updatedOrder) {
      return NextResponse.json(
        {
          error: error
            ? `تعذر تحديث الطلب: ${error.message}`
            : 'الطلب غير موجود أو تعذر تحديث حالته.',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      orderId: updatedOrder.id,
      paymentStatus: updatedOrder.payment_status,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'خطأ غير معروف';
    return NextResponse.json(
      { error: `خطأ أثناء معالجة Webhook الدفع: ${message}` },
      { status: 500 }
    );
  }
}