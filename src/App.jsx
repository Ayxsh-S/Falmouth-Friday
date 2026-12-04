import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import StartPage from './pages/StartPage.jsx';
import FindNamePage from './pages/FindNamePage.jsx';
import SurnamePage from './pages/SurnamePage.jsx';
import BuyPage from './pages/BuyPage.jsx';
import PaymentPage from './pages/PaymentPage.jsx';
import TicketPage from './pages/TicketPage.jsx';

const ORDER = ['start', 'find', 'surname', 'buy', 'pay', 'ticket'];

export default function App() {
    const [event, setEvent] = useState(null);
    const [step, setStep] = useState('start');
    const [direction, setDirection] = useState('forward');
    const [firstName, setFirstName] = useState('');
    const [person, setPerson] = useState(null); // { name, token }
    const [ticket, setTicket] = useState(null);
    const [notice, setNotice] = useState('');
    const current = useRef('start');
    const show = (next) => {
        setDirection(ORDER.indexOf(next) < ORDER.indexOf(current.current) ? 'back' : 'forward');
        current.current = next;
        setStep(next);
    };
    const go = (next) => {
      history.pushState({ step: next }, '');
      show(next);
    };

    useEffect(() => {
      api.event().then(setEvent).catch((e) => setNotice(e.message));
      const params = new URLSearchParams(location.search);
      const session = params.get('session_id');
      if (session) {
        setNotice('Checking your payment…');
        api.confirm(session)
          .then(({ ticket }) => { setTicket(ticket); setNotice(''); show('ticket'); })
          .catch((e) => setNotice(e.message));
      } else if (params.has('cancelled')) {
        setNotice('Payment cancelled. You have not been charged.');
      }
      if (location.search) history.replaceState({ step: 'start' }, '', location.pathname);
      const onPop = (e) => show(e.state?.step ?? 'start');
        addEventListener('popstate', onPop);
        return () => removeEventListener('popstate', onPop);
    }, []);
    if (!event) return <main className="app"><p role="status">{notice || 'Loading…'}</p></main>;
    let screen = step;
    if (screen === 'surname' && !firstName) screen = 'find';
    if ((screen === 'buy' || screen === 'pay') && !person) screen = 'find';
    if ((screen === 'buy' || screen === 'pay') && ticket) screen = 'ticket';
    if (screen === 'ticket' && !ticket) screen = 'start';
    const showTicket = (t) => { setTicket(t); go('ticket'); };
    const restart = () => { setPerson(null); setTicket(null); setFirstName(''); go('start'); };
    return (
      <main className="app">
        {screen !== 'start' && screen !== 'ticket' && (
          <button className="back" onClick={() => history.back()}>Back</button>
        )}
        <section key={screen} className={`screen ${direction}`}>
          {screen === 'start' && <StartPage event={event} notice={notice} onStart={() => { setNotice(''); setPerson(null); setTicket(null); go('find'); }} />}
          {screen === 'find' && <FindNamePage onPick={(name) => { setFirstName(name); setPerson(null); setTicket(null); go('surname'); }} />}
          {screen === 'surname' && (
            <SurnamePage firstName={firstName} onVerified={(result) => {
              setPerson({ name: result.name, token: result.token });
              setTicket(result.ticket);
              go(result.ticket ? 'ticket' : 'buy');
          }} />
        )}
        {screen === 'buy' && <BuyPage event={event} person={person} onDemo={() => go('pay')} onTicket={showTicket} />}
        {screen === 'pay' && <PaymentPage event={event} person={person} onTicket={showTicket} />}
        {screen === 'ticket' && <TicketPage event={event} ticket={ticket} onDone={restart} />}
      </section>
    </main>
  );
}