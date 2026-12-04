import { api } from '../api.js';
import Heading from '../components/Heading.jsx';
import Ticket from '../components/Ticket.jsx';
import useAction from '../components/useAction.js';
import { price } from '../components/price.js';

export default function BuyPage({ event, person, onDemo, onTicket }) {
    const { busy, error, run } = useAction();
    const buy = () => run(async () => {
        const result = await api.checkout(person.token);
        if (result.ticket) onTicket(result.ticket);
        else if (result.demo) onDemo();
        else location.assign(result.url);
    });
    return (
        <>
            <Heading>Yay!!! You're on the list!</Heading>
            <div className="hero"><Ticket event={event} name={person.name} /></div>
            <p className="error" role="alert">{error}</p>
            <div className="actions">
                <button className="primary" onClick={buy} disabled={busy}>{busy ? 'Opening payment…' : `Buy ticket for ${price(event)}`}</button>
            </div>
        </>
    );
}