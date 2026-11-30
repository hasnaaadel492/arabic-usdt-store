'use client';

import { useState } from 'react';
import { Product, ShippingRate, CartItem } from '@/app/types/store';
import { ShoppingBag, Plus, Minus, Trash2, X, ShieldCheck } from 'lucide-react';

interface StoreFrontProps {
  products: Product[];
  shippingRates: ShippingRate[];
}

export default function StoreFront({ products, shippingRates }: StoreFrontProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<string>(
    shippingRates[0]?.country_code || 'SA'
  );
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.product.price_usd) * item.quantity,
    0
  );

  const currentShipping = shippingRates.find(
    (rate) => rate.country_code === selectedCountry
  );
  const shippingCost = cart.length > 0 ? Number(currentShipping?.shipping_cost_usd || 0) : 0;
  const total = subtotal + shippingCost;
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          countryCode: selectedCountry,
          address,
          items: cart.map((i) => ({
            id: i.product.id,
            name: i.product.name,
            price_usd: i.product.price_usd,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
      } else {
        alert(data.error || 'حدث خطأ أثناء تجهيز رابط الدفع');
      }
    } catch {
      alert('تعذر الاتصال بالخادم، حاول مرة أخرى.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* الهيدر */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-emerald-700">متجر النخبة</h1>
            <p className="text-xs text-gray-500">شحن سريع لجميع الدول العربية</p>
          </div>

          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-semibold transition"
          >
            <ShoppingBag className="w-5 h-5" />
            <span>السلة</span>
            {totalItems > 0 && (
              <span className="bg-white text-emerald-700 text-xs font-bold px-2 py-0.5 rounded-full">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* شبكة المنتجات */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-bold text-gray-800">المنتجات المتاحة</h2>
          <span className="inline-flex items-center gap-1.5 text-xs bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full font-medium">
            <ShieldCheck className="w-4 h-4" />
            دفع إلكتروني آمن بالبطاقة (Visa / MasterCard)
          </span>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
            <p className="text-gray-500">لا توجد منتجات مضافة حالياً.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
              >
                <div className="h-56 bg-gray-100 flex items-center justify-center overflow-hidden">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-gray-400 text-sm">بدون صورة</span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-1">
                      {product.name}
                    </h3>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                      {product.description || 'منتج عالي الجودة جاهز للشحن الفوري'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                    <div>
                      <span className="text-xs text-gray-400 block">السعر</span>
                      <span className="text-xl font-bold text-emerald-700">
                        ${Number(product.price_usd).toFixed(2)}
                      </span>
                    </div>

                    <button
                      onClick={() => addToCart(product)}
                      className="bg-gray-900 hover:bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition"
                    >
                      أضف للسلة
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* السلة الجانبية ونموذج الطلب */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-bold">سلة المشتريات وإتمام الطلب</h3>
              <button
                onClick={() => setIsCartOpen(false)}
                className="p-2 text-gray-500 hover:text-gray-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {cart.length === 0 ? (
                <p className="text-center text-gray-500 py-12">السلة فارغة حالياً</p>
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.product.id}
                        className="flex items-center justify-between bg-gray-50 p-3 rounded-xl"
                      >
                        <div>
                          <h4 className="font-semibold text-sm">{item.product.name}</h4>
                          <span className="text-xs text-emerald-700 font-bold">
                            ${(Number(item.product.price_usd) * item.quantity).toFixed(2)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQuantity(item.product.id, -1)}
                            className="p-1 bg-white border rounded-lg hover:bg-gray-100"
                          >
                            {item.quantity === 1 ? (
                              <Trash2 className="w-4 h-4 text-red-500" />
                            ) : (
                              <Minus className="w-4 h-4" />
                            )}
                          </button>
                          <span className="text-sm font-bold w-5 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.product.id, 1)}
                            className="p-1 bg-white border rounded-lg hover:bg-gray-100"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <form id="checkout-form" onSubmit={handleCheckout} className="space-y-3">
                    <h4 className="font-bold text-sm text-gray-800 border-t pt-4">
                      بيانات الشحن والتوصيل
                    </h4>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        دولة الاستلام
                      </label>
                      <select
                        value={selectedCountry}
                        onChange={(e) => setSelectedCountry(e.target.value)}
                        className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm bg-white"
                      >
                        {shippingRates.map((rate) => (
                          <option key={rate.country_code} value={rate.country_code}>
                            {rate.country_name} (+${Number(rate.shipping_cost_usd).toFixed(2)} شحن)
                          </option>
                        ))}
                      </select>
                    </div>

                    <input
                      type="text"
                      required
                      placeholder="الاسم الكامل"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm"
                    />

                    <input
                      type="tel"
                      required
                      placeholder="رقم الواتساب مع مفتاح الدولة (مثال: 966500000000+)"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm"
                    />

                    <textarea
                      required
                      rows={2}
                      placeholder="المدينة والحي والعنوان بالتفصيل"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </form>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-4 border-t border-gray-200 bg-gray-50 space-y-3">
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>قيمة المنتجات:</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>تكلفة الشحن ({currentShipping?.country_name}):</span>
                    <span>${shippingCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t">
                    <span>الإجمالي للدفع:</span>
                    <span className="text-emerald-700">${total.toFixed(2)} USD</span>
                  </div>
                </div>

                <button
                  type="submit"
                  form="checkout-form"
                  disabled={isSubmitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-xl font-bold text-sm transition"
                >
                  {isSubmitting ? 'جاري تجهيز بوابة الدفع...' : 'المتابعة للدفع بالفيزا'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}