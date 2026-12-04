import Heading from '../components/Heading.jsx';
import Ticket from '../components/Ticket.jsx';

export default function StartPage({ event, notice, onStart }) {
    return (
        <>
            <Heading>{event.name}</Heading>
            <p className="lead">Tickets for people on the list. Find your name to get yours.</p>
            {notice && <p className="notice" role="status">{notice}</p>}
            <div className="hero"><Ticket event={event} /></div>
            <div className="actions">
                <button className="primary" onClick={onStart}>Get my ticket</button>
            </div>
        </>
    );
}