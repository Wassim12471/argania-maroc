import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { useApi } from './api.js';

const CartContext = createContext(null);
const KEY = 'argania_cart_v1';

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function reducer(items, action) {
  switch (action.type) {
    case 'add': {
      const { product, quantity } = action;
      const found = items.find((i) => i.productId === product._id);
      if (found) {
        return items.map((i) => (i.productId === product._id ? { ...i, quantity: Math.min(i.quantity + quantity, 20) } : i));
      }
      return [
        ...items,
        {
          productId: product._id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          image: product.images?.[0],
          size: product.size,
          quantity: Math.min(quantity, 20),
        },
      ];
    }
    case 'set':
      return items.map((i) => (i.productId === action.productId ? { ...i, quantity: Math.min(Math.max(action.quantity, 1), 20) } : i));
    case 'remove':
      return items.filter((i) => i.productId !== action.productId);
    case 'clear':
      return [];
    default:
      return items;
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, undefined, load);
  // Réglages de la boutique (frais de livraison, contact): venus du serveur, préchargés dans la page
  const { data: cfg } = useApi('/api/config');
  const shop = { shippingFee: 30, freeShippingFrom: 300, phone: '', email: '', whatsapp: '', businessName: 'Argania Maroc', ...(cfg || {}) };

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* stockage indisponible: le panier reste en mémoire */
    }
  }, [items]);

  const value = useMemo(() => {
    const count = items.reduce((n, i) => n + i.quantity, 0);
    const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);
    const shipping = items.length === 0 || subtotal >= shop.freeShippingFrom ? 0 : shop.shippingFee;
    return {
      shop,
      items,
      count,
      subtotal,
      shipping,
      total: subtotal + shipping,
      add: (product, quantity = 1) => dispatch({ type: 'add', product, quantity }),
      setQuantity: (productId, quantity) => dispatch({ type: 'set', productId, quantity }),
      remove: (productId) => dispatch({ type: 'remove', productId }),
      clear: () => dispatch({ type: 'clear' }),
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, cfg]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
