import { useEffect, useRef } from 'react';

export default function Heading({ children }) {
    const ref = useRef(null);
    useEffect(() => { ref.current.focus({ preventScroll: true }); }, []);
    return <h1 ref={ref} tabIndex={-1}>{children}</h1>;
} 