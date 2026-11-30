export interface Product {
  id: string;
  name: string;
  description: string | null;
  price_usd: number;
  image_url: string | null;
  stock: number;
  is_active: boolean;
}

export interface ShippingRate {
  id: string;
  country_code: string;
  country_name: string;
  shipping_cost_usd: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}