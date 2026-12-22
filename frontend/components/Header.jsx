import { useEffect, useState } from 'react';

export default function Header() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    addEventListener('online', update); addEventListener('offline', update);
    return () => { removeEventListener('online', update); removeEventListener('offline', update); };
  }, []);
  return (
    <header className="site">
      <strong>ONKNET BERSAMA ALFANET</strong>
      <span className={online ? 'status on' : 'status'}>{online ? 'Online' : 'Offline'}</span>
      <p>Cepat • Stabil • Lancar</p>
    </header>
  );
}
