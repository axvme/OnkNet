import { useState } from 'react';

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    // browser captive portal sering tidak mendukung Clipboard API
    const t = document.createElement('textarea');
    t.value = text; document.body.append(t); t.select();
    const ok = document.execCommand('copy'); t.remove();
    return ok;
  }
}

export default function VoucherDisplay({ voucher: { username, password }, paket }) {
  const [note, setNote] = useState('');
  const single = !password || password === username;
  const boxes = single ? [['KODE VOUCHER', username]] : [['Username', username], ['Password', password]];
  const message = `Voucher ONKNET ${paket}\n${boxes.map(([l, v]) => `${l}: ${v}`).join('\n')}`;
  return (
    <section>
      {boxes.map(([label, value]) => (
        <div className="code" key={label}>
          <span>{label}</span><output>{value}</output>
          <button onClick={async () => setNote(await copy(value) ? `${label} disalin.` : 'Gagal menyalin, tekan lama kodenya.')}>Salin</button>
        </div>
      ))}
      <p role="status">{note}</p>
      <a className="button wa" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Kirim ke WA</a>
    </section>
  );
}
