export default function Ticket({ event, name, code, demo }) {
    return (
        <article className="ticket">
            <div className="ticket-main">
                <p className="ticket-event">{event.name}</p>
                <p className={name ? 'ticket-name' : 'ticket-name blank'}>{name ?? 'Your name here'}</p>
            </div>
            <div className="ticket-stub">
                <p>{event.date}</p>
                <p>{event.time}</p>
                <p>{event.venue}</p>
                {code && <p className="ticket-code">Ticket {code}</p>}
                {demo && <p>Demo ticket, not valid for entry</p>}
            </div>
        </article>
    );
}