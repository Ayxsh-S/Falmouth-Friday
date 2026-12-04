async function request(path, body) {
    let res;
    try {
        res = await fetch(path,  body && { method: 'POST', headers: {'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    } catch {
        throw new Error('No connection. Check your signal and try again.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Try again.');
    return data;
}

export const api = {
    event: () => request('/api/event'),
    search: (q) => request(`/api/guests?q=${encodeURIComponent(q)}`),
    verify: (firstName, surname) => request('/api/verify', { firstName, surname }),
    checkout: (token) => request('/api/checkout', { token }),
    demoPay: (token) => request('/api/demo-pay', { token }),
    confirm: (id) => request(`/api/confirm?session_id=${encodeURIComponent(id)}`),
};

