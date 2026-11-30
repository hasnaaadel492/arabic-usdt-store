'use client';

import { Suspense, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, CreditCard, Wallet } from 'lucide-react';

function CheckoutContent() {
  const params = useParams<{ orderId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const orderId = params.orderId;
  const amount = searchParams.get('amount') || '0.00';

  const [isConfirming, setIsConfirming] = useState(false);
  const [paidDone, setPaidDone] = useState(false);

  const simulateCardPaymentSuccess = async () => {
    setIsConfirming(true);
    try {
      const res = await fetch('/api/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          status: 'paid',
          paymentReference: `VISA-USDT-${Date.now()}`,
        }),
      });

      if (res.ok) {
        setPaidDone(true);
      } else {
        alert('تعذر تأكيد الدفع، راجعي إعدادات الـ Webhook.');
      }
    } catch {
      alert('حدث خطأ أثناء تأكيد الدفع.');
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3 border-b pb-4">
          <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">إتمام الدفع بالبطاقة</h1>
            <p className="text-xs text-gray-500">يتم تحويل المستحقات للتاجر بعملة USDT</p>
          </div>
        </div>

        <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">رقم الطلب:</span>
            <span className="font-mono text-xs font-semibold">{orderId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">المبلغ المستحق:</span>
            <span className="font-bold text-emerald-700">${amount} USD / USDT</span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t text-xs text-gray-600">
            <span className="flex items-center gap-1">
              <Wallet className="w-4 h-4 text-emerald-600" />
              التسوية:
            </span>
            <span>محفظة التاجر (USDT)</span>
          </div>
        </div>

        {paidDone ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className="font-bold text-emerald-900">تم تأكيد الدفع بنجاح!</h2>
            <p className="text-xs text-emerald-700">
              تم تحديث حالة الطلب إلى <strong>paid</strong> وأصبح جاهزاً للتجهيز والشحن.
            </p>
            <button
              onClick={() => router.push('/')}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-sm font-semibold transition"
            >
              العودة للمتجر
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <button
              onClick={simulateCardPaymentSuccess}
              disabled={isConfirming}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-xl font-bold text-sm transition"
            >
              {isConfirming ? 'جاري تأكيد الدفع...' : 'تأكيد الدفع (اختبار نجاح العملية)'}
            </button>

            <button
              onClick={() => router.push('/')}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl text-sm font-medium transition"
            >
              إلغاء والعودة
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CheckoutSimulationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-gray-500">
          جاري تحميل صفحة الدفع...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}