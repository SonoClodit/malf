import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { baci } from '../data/menu';
import { useBistro } from '../state/bistro';
import { Sheet } from './Sheet';

// Cart summary above the bottom bar; it opens the order to review and send.
export function CartBar() {
  const { cart, count, total, setQty, send, sending } = useBistro();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="cart-bar" onClick={() => setOpen(true)}>
        <span className="cart-count">{count}</span>
        <b>Vedi ordine</b>
        <span>{baci(total)}</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Il tuo ordine">
        <ul className="rows">
          {cart.map((line) => (
            <li className="row" key={line.id}>
              <span className="row-main"><b>{line.name}</b><small>{baci(line.price * line.qty)}</small></span>
              <span className="stepper">
                <button type="button" aria-label={`Togli ${line.name}`} onClick={() => setQty(line, line.qty - 1)}><Minus size={16} /></button>
                <span>{line.qty}</span>
                <button type="button" aria-label={`Aggiungi ${line.name}`} onClick={() => setQty(line, line.qty + 1)}><Plus size={16} /></button>
              </span>
            </li>
          ))}
        </ul>
        <div className="total"><span>Totale</span><strong>{baci(total)}</strong></div>
        <button type="button" className="button primary" disabled={sending} onClick={() => void send()}>{sending ? 'Invio in corso…' : 'Invia l’ordine'}</button>
        <p className="footnote">Il conto si salda esclusivamente in baci e coccole. Non si accettano contanti né carte di credito.</p>
      </Sheet>
    </>
  );
}
