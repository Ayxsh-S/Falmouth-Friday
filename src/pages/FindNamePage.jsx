import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Heading from '../components/Heading.jsx';

export default function FindNamePage({ onPick }) {
    const [query, setQuery] = useState('');
    const [result, setResult] = useState({ query: '', names: [] });
    const [error, setError] = useState('');
    const typed = query.trim();
    useEffect(() => {
        setError('');
        if (typed.length < 2) return;
        let stale = false;
        const timer = setTimeout(() => {
            api.search(typed)
                .then(({ names }) => !stale && setResult({ query: typed, names }))
                .catch((e) => !stale && setError(e.message));
            }, 200);
        return () => { stale = true; clearTimeout(timer); };
    }, [typed]);
    const ready = typed.length >= 2 && result.query === typed;

    return (
        <>
            <Heading>Find your name</Heading>
            <label htmlFor="first">First name</label>
            <input id="first" type="search" autoComplete="off" autoCapitalize="words" spellCheck={false}
                maxLength={40} value={query} onChange={(e) => setQuery(e.target.value)} />
            <div aria-live="polite">
                {error && <p className="error">{error}</p>}
                {typed.length < 2 && <p className="hint">Type at least two letters.</p>}
                {ready && !result.names.length && <p className="hint">No one by that name is on the list. Check the spelling or ask the organiser.</p>}
                {ready && result.names.length > 0 && (
                    <ul className="names">
                        {result.names.map((name) => (
                            <li key={name}><button onClick={() => onPick(name)}>{name}<span>Select</span></button></li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}