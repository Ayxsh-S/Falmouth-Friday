import { useState } from 'react';
import { api } from '../api.js';
import Heading from '../components/Heading.jsx';
import useAction from '../components/useAction.js';

export default function SurnamePage({ firstName, onVerified }) {
    const [surname, setSurname] = useState('');
    const { busy, error, run } = useAction();
    const submit = (e) => {
        e.preventDefault();
        run(async () => onVerified(await api.verify(firstName, surname)));
    };
    return (
        <form onSubmit={submit} className="fill">
            <Heading>Is that you, {firstName}?</Heading>
            <p className="lead">Enter your surname to confirm.</p>
            <label htmlFor="surname">Surname</label>
            <input id="surname" autoComplete="family-name" autoCapitalize="words" spellCheck={false} maxLength={60}
                value={surname} onChange={(e) => setSurname(e.target.value)}
                aria-invalid={!!error} aria-describedby="surname-error" />
            <p id="surname-error" className="error" role="alert">{error}</p>
            <div className="actions">
                <button className="primary" disabled={busy || !surname.trim()}>{busy ? 'Checking…' : 'Confirm it’s me'}</button>
            </div>
        </form>
    );
}