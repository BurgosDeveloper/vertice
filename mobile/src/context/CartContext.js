import React, { createContext, useContext, useState, useCallback } from 'react';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [cartType, setCartType] = useState(null);

  const addToCart = useCallback((item, type) => {
    // Prevent mixing FOOD and SHOP_PRODUCT in the same cart
    if (cartType && cartType !== type) {
      throw new Error(
        `No puedes mezclar productos de ${cartType === 'FOOD' ? 'Menú Nutricional' : 'Tienda'} con ${type === 'FOOD' ? 'Menú Nutricional' : 'Tienda'}. Vacía tu carrito primero.`
      );
    }

    setCartItems((prev) => {
      const existingIndex = prev.findIndex((ci) => ci.id === item.id);
      if (existingIndex !== -1) {
        // Increment quantity
        const updated = [...prev];
        const existing = updated[existingIndex];
        // Check stock for products
        if (type === 'SHOP_PRODUCT' && item.stock != null && existing.quantity >= item.stock) {
          return prev; // Don't exceed stock
        }
        updated[existingIndex] = { ...existing, quantity: existing.quantity + 1 };
        return updated;
      }
      // Add new item
      return [
        ...prev,
        {
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          type,
          imageUrl: item.imageUrl || null,
          stock: item.stock != null ? item.stock : null,
        },
      ];
    });

    setCartType(type);
  }, [cartType]);

  const removeFromCart = useCallback((itemId) => {
    setCartItems((prev) => {
      const updated = prev.filter((ci) => ci.id !== itemId);
      if (updated.length === 0) {
        setCartType(null);
      }
      return updated;
    });
  }, []);

  const updateQuantity = useCallback((itemId, change) => {
    setCartItems((prev) => {
      const updated = prev.map((ci) => {
        if (ci.id !== itemId) return ci;
        const newQty = ci.quantity + change;
        if (newQty <= 0) return null;
        // Check stock for products
        if (ci.type === 'SHOP_PRODUCT' && ci.stock != null && newQty > ci.stock) {
          return ci;
        }
        return { ...ci, quantity: newQty };
      }).filter(Boolean);

      if (updated.length === 0) {
        setCartType(null);
      }
      return updated;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
    setCartType(null);
  }, []);

  const getCartTotal = useCallback(() => {
    return cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cartItems]);

  const getCartCount = useCallback(() => {
    return cartItems.reduce((sum, item) => sum + item.quantity, 0);
  }, [cartItems]);

  const value = {
    cartItems,
    cartType,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartTotal,
    getCartCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
