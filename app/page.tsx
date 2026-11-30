import { Suspense } from 'react';
import { supabase } from '@/app/lib/supabase';
import StoreFront from '@/app/components/StoreFront';

async function StoreDataLoader() {
  const [{ data: products }, { data: shippingRates }] = await Promise.all([
    supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('shipping_rates')
      .select('*')
      .order('country_name', { ascending: true }),
  ]);

  return (
    <StoreFront
      products={products || []}
      shippingRates={shippingRates || []}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-gray-500">
          جاري تحميل المتجر...
        </div>
      }
    >
      <StoreDataLoader />
    </Suspense>
  );
}