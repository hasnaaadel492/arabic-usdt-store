'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/app/lib/supabase';
import { Product } from '@/app/types/store';
import { PackagePlus, CheckCircle2, ShoppingBag, ArrowRight } from 'lucide-react';

interface OrderItemSummary {
  id: string;
  name: string;
  price_usd: number;
  quantity: number;
}

interface PaidOrder {
  id: string;
  customer_name: string;
  customer_phone: string;
  country_code: string;
  address: string;
  items: OrderItemSummary[];
  subtotal_usd: number;
  shipping_usd: number;
  total_usd: number;
  payment_status: string;
  payment_reference: string | null;
  created_at: string;
}

export default function AdminDashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [paidOrders, setPaidOrders] = useState<PaidOrder[]>([]);

  // حقول إضافة منتج جديد
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priceUsd, setPriceUsd] = useState('25');
  const [stock, setStock] = useState('20');
  const [imageUrl, setImageUrl] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadDashboardData = async () => {
    setLoading(true);

    const [{ data: prodData, error: prodErr }, { data: ordData, error: ordErr }] =
      await Promise.all([
        supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('orders')
          .select('*')
          .eq('payment_status', 'paid')
          .order('created_at', { ascending: false }),
      ]);

    if (prodErr) {
      setFeedback({ type: 'err', text: `خطأ في تحميل المنتجات: ${prodErr.message}` });
    } else {
      setProducts(prodData || []);
    }

    if (ordErr) {
      setFeedback({ type: 'err', text: `خطأ في تحميل الطلبات المدفوعة: ${ordErr.message}` });
    } else {
      setPaidOrders((ordData as PaidOrder[]) || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const { error } = await supabase.from('products').insert({
      name: name.trim(),
      description: description.trim() || null,
      price_usd: Number(priceUsd),
      stock: Math.max(0, Number(stock) || 0),
      image_url: imageUrl.trim() || null,
      is_active: true,
    });

    if (error) {
      setFeedback({ type: 'err', text: `تعذر إضافة المنتج: ${error.message}` });
    } else {
      setFeedback({ type: 'ok', text: 'تمت إضافة المنتج بنجاح وأصبح متاحاً في المتجر.' });
      setName('');
      setDescription('');
      setImageUrl('');
      await loadDashboardData();
    }

    setSaving(false);
  };

  const totalPaidRevenueUsd = paidOrders.reduce(
    (sum, order) => sum + Number(order.total_usd || 0),
    0
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* الهيدر */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <div>
            <h1 className="text-xl font-bold text-gray-900">لوحة تحكم التاجر</h1>
            <p className="text-xs text-gray-500">
              إدارة المنتجات وعرض الطلبات المدفوعة (USDT) فقط
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition"
          >
            <ArrowRight className="w-4 h-4" />
            <span>عرض المتجر</span>
          </Link>
        </div>

        {/* بطاقات ملخص سريعة */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200">
            <span className="text-xs text-gray-500 block mb-1">الطلبات المدفوعة</span>
            <span className="text-2xl font-bold text-gray-900">{paidOrders.length}</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200">
            <span className="text-xs text-gray-500 block mb-1">إجمالي المحصّل (USDT)</span>
            <span className="text-2xl font-bold text-emerald-700">
              ${totalPaidRevenueUsd.toFixed(2)}
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200">
            <span className="text-xs text-gray-500 block mb-1">عدد المنتجات</span>
            <span className="text-2xl font-bold text-gray-900">{products.length}</span>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-4 rounded-xl text-sm font-medium border ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* نموذج إضافة منتج جديد */}
        <form
          onSubmit={handleAddProduct}
          className="bg-white p-6 rounded-2xl border border-gray-200 space-y-4 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-emerald-600" />
            <h2 className="font-bold text-gray-800">إضافة منتج جديد</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="اسم المنتج"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border border-gray-300 rounded-xl px-3 py-2 text-sm"
            />

            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="السعر بالدولار (USD)"
              value={priceUsd}
              onChange={(e) => setPriceUsd(e.target.value)}
              className="border border-gray-300 rounded-xl px-3 py-2 text-sm"
            />

            <input
              type="number"
              min="0"
              required
              placeholder="الكمية المتاحة"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="border border-gray-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <input
            type="url"
            placeholder="رابط صورة المنتج (اختياري)"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm"
          />

          <textarea
            rows={2}
            placeholder="وصف مختصر للمنتج"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm"
          />

          <button
            type="submit"
            disabled={saving}
            className="bg-gray-900 hover:bg-emerald-600 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition"
          >
            {saving ? 'جاري الحفظ...' : 'حفظ المنتج'}
          </button>
        </form>

        {/* جدول الطلبات المدفوعة فقط */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-emerald-600" />
              <h2 className="font-bold text-gray-800">الطلبات المدفوعة فقط (Paid Orders)</h2>
            </div>
            <button
              onClick={loadDashboardData}
              className="text-xs text-emerald-700 hover:underline font-semibold"
            >
              تحديث القائمة
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-gray-500 py-6 text-center">جاري تحميل الطلبات...</p>
          ) : paidOrders.length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">
              لا توجد طلبات مدفوعة حتى الآن.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-500 text-xs">
                    <th className="py-3 px-2">العميل</th>
                    <th className="py-3 px-2">الدولة والعنوان</th>
                    <th className="py-3 px-2">المنتجات</th>
                    <th className="py-3 px-2">الإجمالي</th>
                    <th className="py-3 px-2">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paidOrders.map((order) => (
                    <tr key={order.id} className="align-top">
                      <td className="py-3 px-2">
                        <div className="font-bold text-gray-900">{order.customer_name}</div>
                        <div className="text-xs text-gray-500" dir="ltr">
                          {order.customer_phone}
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <span className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded font-semibold mb-1">
                          {order.country_code}
                        </span>
                        <div className="text-xs text-gray-600">{order.address}</div>
                      </td>
                      <td className="py-3 px-2">
                        <ul className="space-y-1 text-xs">
                          {(order.items || []).map((item, idx) => (
                            <li key={`${item.id}-${idx}`}>
                              {item.name} × {item.quantity}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="py-3 px-2 font-bold text-emerald-700">
                        ${Number(order.total_usd).toFixed(2)} USDT
                      </td>
                      <td className="py-3 px-2">
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-xs font-semibold px-2.5 py-1 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          paid
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}