import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import api from './services/api';

import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';

function App() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get('/products')
            .then(response => {
                setProducts(response.data);
            })
            .catch(() => {
                setError('Không thể tải dữ liệu');
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    return (
        <div className="container mt-5">
            <h2>Danh sách sản phẩm</h2>

            {loading && <p>Đang tải dữ liệu...</p>}

            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            <table className="table table-bordered table-striped">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Tên sản phẩm</th>
                        <th>Giá</th>
                        <th>Số lượng</th>
                    </tr>
                </thead>

                <tbody>
                    {products.map(product => (
                        <tr key={product.id}>
                            <td>{product.id}</td>
                            <td>{product.name}</td>
                            <td>{product.price}</td>
                            <td>{product.quantity}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

createRoot(document.getElementById('root')).render(<App />);