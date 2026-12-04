import { api } from '../api.js';
import Heading from '../components/Heading.jsx';
import useAction from '../components/useAction.js';
import { price } from '../components/price.js';

export default function PaymentPage({ event, person, onTicket }) {
    const { busy, error, run } = useAction();
    const pay = () => run(async () => onTicket((await api.demoPay(person.token)).ticket));
    return (
        <>
            <Heading>Payment</Heading>
            <dl className="summary">
                <div><dt>Ticket for</dt><dd>{person.name}</dd></div>
                <div><dt>Event</dt><dd>{event.name}</dd></div>
                <div className="total"><dt>Total</dt><dd>{price(event)}</dd></div>
            </dl>
            <p className="notice">Demo payment. No card is needed and no money moves. Connect Stripe to take real payments.</p> 
            {/* this was for testing not needed now */}
            <p className="error" role="alert">{error}</p>
            <div className="actions">
                <button className="primary" onClick={pay} disabled={busy}>{busy ? 'Paying…' : `Pay ${price(event)} (demo)`}</button>
            </div>
        </>
    );
}