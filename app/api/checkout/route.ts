import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

interface CheckoutItemInput {
  id: string;
  quantity: number;
}

interface CheckoutBody {
  customerName: string;
  customerPhone: string;
  countryCode: string;
  address: string;
  items: CheckoutItemInput[];
}

function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('إعدادات Supabase غير مكتملة في متغيرات البيئة.');
  }

  return createClient(supabaseUrl, supabaseKey);
}

export async function POST(req: NextRequest) {
  try {
    const supabaseServer = getSupabaseClient();
    const body: CheckoutBody = await req.json();
    const { customerName, customerPhone, countryCode, address, items } = body;

    if (
      !customerName?.trim() ||
      !customerPhone?.trim() ||
      !countryCode?.trim() ||
      !address?.trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        { error: 'يرجى استكمال جميع بيانات الشحن واختيار منتج واحد على الأقل.' },
        { status: 400 }
      );
    }

    const productIds = items.map((i) => i.id);
    const { data: dbProducts, error: productsError } = await supabaseServer
      .from('products')
      .select('id, name, price_usd, stock, is_active')
      .in('id', productIds)
      .eq('is_active', true);

    if (productsError || !dbProducts || dbProducts.length === 0) {
      return NextResponse.json(
        {
          error: productsError
            ? `تعذر التحقق من المنتجات: ${productsError.message}`
            : 'تعذر التحقق من المنتجات المختارة.',
        },
        { status: 400 }
      );
    }

    const { data: shippingRate, error: shippingError } = await supabaseServer
      .from('shipping_rates')
      .select('shipping_cost_usd')
      .eq('country_code', countryCode)
      .single();

    if (shippingError || !shippingRate) {
      return NextResponse.json(
        {
          error: shippingError
            ? `خطأ في سعر الشحن: ${shippingError.message}`
            : 'الدولة المختارة غير مدعومة حالياً للشحن.',
        },
        { status: 400 }
      );
    }

    let subtotalUsd = 0;
    const verifiedItems: Array<{
      id: string;
      name: string;
      price_usd: number;
      quantity: number;
    }> = [];

    for (const item of items) {
      const dbProduct = dbProducts.find((p) => p.id === item.id);
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));

      if (!dbProduct) {
        return NextResponse.json(
          { error: 'أحد المنتجات لم يعد متاحاً.' },
          { status: 400 }
        );
      }

      const unitPrice = Number(dbProduct.price_usd);
      subtotalUsd += unitPrice * qty;

      verifiedItems.push({
        id: dbProduct.id,
        name: dbProduct.name,
        price_usd: unitPrice,
        quantity: qty,
      });
    }

    const shippingUsd = Number(shippingRate.shipping_cost_usd);
    const totalUsd = Number((subtotalUsd + shippingUsd).toFixed(2));

    const { data: order, error: orderError } = await supabaseServer
      .from('orders')
      .insert({
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        country_code: countryCode,
        address: address.trim(),
        items: verifiedItems,
        subtotal_usd: subtotalUsd,
        shipping_usd: shippingUsd,
        total_usd: totalUsd,
        payment_status: 'pending',
      })
      .select('id')
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        {
          error: orderError
            ? `تعذر حفظ الطلب: ${orderError.message}`
            : 'حدث خطأ أثناء حفظ الطلب.',
        },
        { status: 500 }
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
    const paymentUrl = `${appUrl}/checkout/${order.id}?amount=${totalUsd}&currency=USDT`;

    return NextResponse.json({
      orderId: order.id,
      totalUsd,
      paymentUrl,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'خطأ غير معروف';
    return NextResponse.json(
      { error: `خطأ غير متوقع في الخادم: ${message}` },
      { status: 500 }
    );
  }
}