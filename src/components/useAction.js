import { useState } from 'react';

export default function useAction() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const run = async (task) => {
        setBusy(true);
        setError('');
        try { await task(); } catch (e) { setError(e.message); } finally { setBusy(false); }
    };
    return { busy, error, run };
}