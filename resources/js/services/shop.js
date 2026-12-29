import api from './api';

/**
 * @param {string} path
 * @param {import('axios').AxiosRequestConfig} [options]
 */
export async function shop(path, { method = 'get', data, signal, params, timeout } = {}) {
    const response = await api.request({ url: `/cua-hang/${path}`, method, data, signal, params, timeout });
    return response.data;
}

export function requestMessage(error) {
    const data = error.response?.data;
    return Object.values(data?.errors ?? {}).flat()[0] ?? data?.message ?? 'Không thể kết nối. Vui lòng thử lại.';
}
