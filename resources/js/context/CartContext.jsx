import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'dt-food-cart-v1';

function readStoredCart() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];

        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function CartProvider({ children }) {
    const [items, setItems] = useState(readStoredCart);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        } catch {
            // Bỏ qua lỗi localStorage (chế độ riêng tư...).
        }
    }, [items]);

    const addItem = (product, quantity = 1) => {
        const qty = Math.max(1, Math.floor(Number(quantity) || 1));

        setItems((previous) => {
            const existing = previous.find((item) => item.id === product.id);

            if (existing) {
                return previous.map((item) =>
                    item.id === product.id
                        ? { ...item, quantity: item.quantity + qty }
                        : item,
                );
            }

            return [
                ...previous,
                {
                    id: product.id,
                    name: product.name,
                    price: product.price,
                    image: product.image,
                    quantity: qty,
                },
            ];
        });
    };

    const updateQuantity = (id, quantity) => {
        const qty = Math.max(1, Math.floor(Number(quantity) || 1));

        setItems((previous) =>
            previous.map((item) =>
                item.id === id ? { ...item, quantity: qty } : item,
            ),
        );
    };

    const removeItem = (id) => {
        setItems((previous) => previous.filter((item) => item.id !== id));
    };

    const clearCart = () => setItems([]);

    const { count, amount } = useMemo(
        () =>
            items.reduce(
                (totals, item) => ({
                    count: totals.count + item.quantity,
                    amount:
                        totals.amount +
                        item.quantity * Number(item.price ?? 0),
                }),
                { count: 0, amount: 0 },
            ),
        [items],
    );

    const value = useMemo(
        () => ({
            items,
            addItem,
            updateQuantity,
            removeItem,
            clearCart,
            count,
            amount,
        }),
        [items, count, amount],
    );

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
    const context = useContext(CartContext);

    if (!context) {
        throw new Error('useCart phải được dùng bên trong CartProvider.');
    }

    return context;
}
