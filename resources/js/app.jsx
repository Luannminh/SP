import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import '../css/app.css';

import { CartProvider } from './context/CartContext';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ProductListPage from './pages/ProductListPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import NotFoundPage from './pages/NotFoundPage';

function App() {
    return (
        <CartProvider>
            <BrowserRouter>
                <div className="app-shell d-flex flex-column min-vh-100">
                    <Header />

                    <main className="flex-grow-1">
                        <Routes>
                            <Route path="/" element={<HomePage />} />
                            <Route path="/san-pham" element={<ProductListPage />} />
                            <Route
                                path="/san-pham/:productId"
                                element={<ProductDetailPage />}
                            />
                            <Route path="/gio-hang" element={<CartPage />} />
                            <Route path="*" element={<NotFoundPage />} />
                        </Routes>
                    </main>

                    <Footer />
                </div>
            </BrowserRouter>
        </CartProvider>
    );
}

createRoot(document.getElementById('root')).render(<App />);
