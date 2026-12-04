import Heading from '../components/Heading.jsx';
import Ticket from '../components/Ticket.jsx';

export default function TicketPage({ event, ticket, onDone }) {
    return (
        <>
            <Heading>Here's your ticket</Heading>
            <div className="hero printed"><Ticket event={event} name={ticket.name} code={ticket.code} demo={ticket.paidWith === 'demo'} /></div>
            <p className="lead">Take a screenshot and show it at the door. You can also find it again by searching your name.</p>
            <div className="actions">
                <button className="secondary" onClick={onDone}>Back to start</button>
            </div>
        </>
    );
}