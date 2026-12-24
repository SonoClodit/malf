import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, ChevronRight, Minus, Plus, ReceiptText } from 'lucide-react';
import { CategoryBar } from '../components/CategoryBar';
import { Page } from '../components/Page';
import { Sheet } from '../components/Sheet';
import { voucherLine } from '../data/christmas';
import { baci, MENU } from '../data/menu';
import type { Order, OrderStatus } from '../lib/api';
import { navigate } from '../lib/router';
import { formatWhen } from '../lib/time';
import { useBistro } from '../state/bistro';

const ORDERS = '/bistro/ordini';
const sectionId = (index: number) => `menu-${index}`;

export function BistroScreen() {
  const { cart, setQty, openOrders } = useBistro();
  const [active, setActive] = useState(0);
  const [adding, setAdding] = useState(false);
  // A tapped category stays selected until the user scrolls by hand: the short last sections
  // can never reach the top of the screen, so position alone would pick the wrong one.
  const pinned = useRef(false);

  useEffect(() => {
    const scroller = document.querySelector<HTMLElement>('.page');
    if (!scroller) return;
    const onScroll = () => {
      if (pinned.current) return;
      const line = window.innerHeight * 0.4;
      const passed = MENU.filter((_, i) => (document.getElementById(sectionId(i))?.getBoundingClientRect().top ?? Infinity) < line).length;
      setActive(Math.max(0, passed - 1));
    };
    const release = () => { pinned.current = false; };
    onScroll();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    scroller.addEventListener('wheel', release, { passive: true });
    scroller.addEventListener('touchmove', release, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      scroller.removeEventListener('wheel', release);
      scroller.removeEventListener('touchmove', release);
    };
  }, []);

  const select = (title: string) => {
    const index = MENU.findIndex((section) => section.title === title);
    pinned.current = true;
    setActive(index);
    document.getElementById(sectionId(index))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const preparing = openOrders.filter((order) => order.status === 'in preparazione').length;

  return (
    <Page
      id="bistro"
      title="Bistrot"
      action={(
        <button type="button" className="bar-button" aria-label="Ordini" onClick={() => navigate(ORDERS)}>
          <ReceiptText size={21} />
          {openOrders.length > 0 && <span className="badge">{openOrders.length}</span>}
        </button>
      )}
    >
      {openOrders.length > 0 && (
        <button type="button" className="banner" onClick={() => navigate(ORDERS)}>
          <span><b>{openOrders.length === 1 ? 'Un ordine aperto' : `${openOrders.length} ordini aperti`}</b><small>{preparing ? 'In cucina si sta preparando' : 'In attesa dello chef'}</small></span>
          <ChevronRight size={18} />
        </button>
      )}
      <CategoryBar titles={MENU.map((section) => section.title)} active={MENU[active].title} onSelect={select} />
      {MENU.map((section, i) => (
        <section className="menu-section" id={sectionId(i)} key={section.title}>
          <h2>{section.title}</h2>
          <ul className="rows">
            {section.items.map((dish) => {
              const qty = cart.find((line) => line.id === dish.id)?.qty ?? 0;
              return (
                <li className="row" key={dish.id}>
                  <span className="row-main">
                    <b>{dish.name}</b>
                    {dish.description && <span>{dish.description}</span>}
                    <small>{baci(dish.price)}</small>
                  </span>
                  {dish.multiple && qty > 0 ? (
                    <span className="stepper">
                      <button type="button" aria-label={`Togli ${dish.name}`} onClick={() => setQty(dish, qty - 1)}><Minus size={16} /></button>
                      <span>{qty}</span>
                      <button type="button" aria-label={`Aggiungi ${dish.name}`} onClick={() => setQty(dish, qty + 1)}><Plus size={16} /></button>
                    </span>
                  ) : (
                    <button type="button" className={qty ? 'add on' : 'add'} aria-pressed={qty > 0} aria-label={qty ? `Togli ${dish.name}` : `Aggiungi ${dish.name}`} onClick={() => setQty(dish, qty ? 0 : 1)}>
                      {qty ? <Check size={18} /> : <Plus size={18} />}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <button type="button" className="button" onClick={() => setAdding(true)}><Plus size={18} /> Chiedi qualcosa fuori menù</button>
      <Sheet open={adding} onClose={() => setAdding(false)} title="Fuori menù">
        <CustomDishForm onAdd={(name, price) => { setQty({ id: `custom-${crypto.randomUUID()}`, name, price }, 1); setAdding(false); }} />
      </Sheet>
    </Page>
  );
}

function CustomDishForm({ onAdd }: { onAdd: (name: string, price: number) => void }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const value = Number(price);
  const valid = name.trim() !== '' && price !== '' && Number.isInteger(value) && value >= 0 && value <= 999;
  const submit = (event: FormEvent) => { event.preventDefault(); if (valid) onAdd(name.trim(), value); };
  return (
    <form className="form" onSubmit={submit}>
      <div className="form-row">
        <label>Piatto o desiderio<input autoFocus maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Baci<input className="center" inputMode="numeric" pattern="[0-9]*" maxLength={3} value={price} onChange={(event) => setPrice(event.target.value)} /></label>
      </div>
      <button type="submit" className="button primary" disabled={!valid}>Aggiungi all’ordine</button>
    </form>
  );
}

const STEPS: { status: OrderStatus; label: string; next?: string }[] = [
  { status: 'nuovo', label: 'Ricevuto', next: 'Inizia a preparare' },
  { status: 'in preparazione', label: 'In preparazione', next: 'Segna come servito' },
  { status: 'servito', label: 'Servito' },
];

export function OrdersScreen() {
  const { orders, openOrders, ordersStatus } = useBistro();
  const served = orders.filter((order) => order.status === 'servito');
  return (
    <Page id="orders" title="Ordini" back="/bistro" backLabel="Torna al menù">
      {ordersStatus === 'offline' && <p className="notice">Ordini non aggiornati: riprovo appena torna la connessione.</p>}
      {orders.length === 0 && ordersStatus !== 'offline' && (
        <div className="empty">
          <p>{ordersStatus === 'loading' ? 'Controllo gli ordini…' : 'Ancora nessun ordine. La prima serata parte dal menù.'}</p>
          {ordersStatus === 'ready' && <button type="button" className="button" onClick={() => navigate('/bistro')}>Vai al menù</button>}
        </div>
      )}
      {openOrders.map((order) => <OpenOrder key={order.id} order={order} />)}
      {served.length > 0 && (
        <section className="served">
          <h2>Serviti</h2>
          <ul className="rows">{served.map((order) => <ServedOrder key={order.id} order={order} />)}</ul>
        </section>
      )}
    </Page>
  );
}

function OpenOrder({ order }: { order: Order }) {
  const { advance } = useBistro();
  const step = Math.max(0, STEPS.findIndex((item) => item.status === order.status));
  return (
    <article className="ticket">
      <header><b>{STEPS[step].label}</b><small>{formatWhen(order.createdAt)}</small></header>
      <div className="progress" aria-hidden="true">{STEPS.map((item, i) => <span key={item.status} className={i <= step ? 'on' : ''} />)}</div>
      <ul>{order.lines.map((line, i) => <li key={i}><span>{line.qty > 1 && `${line.qty}\u00a0×\u00a0`}{line.name}</span><span>{baci(line.price * line.qty)}</span></li>)}</ul>
      <div className="total"><span>Totale</span><strong>{baci(order.total)}</strong></div>
      <button type="button" className="button primary" onClick={() => void advance(order, STEPS[step + 1].status)}>{STEPS[step].next}</button>
    </article>
  );
}

function ServedOrder({ order }: { order: Order }) {
  const { addLines } = useBistro();
  const dishes = MENU.flatMap((section) => section.items);
  const again = () => {
    addLines(order.lines.map((line) => ({ ...line, id: dishes.find((dish) => dish.name === line.name && dish.price === line.price)?.id ?? `custom-${line.name}` })));
    navigate('/bistro');
  };
  return (
    <li className="row">
      <span className="row-main">
        <b>{formatWhen(order.createdAt)}</b>
        <span>{order.lines.map((line) => (line.qty > 1 ? `${line.qty}\u00a0×\u00a0${line.name}` : line.name)).join(', ')}</span>
        <small>{baci(order.total)}</small>
      </span>
      {!order.lines.some((line) => line.name.startsWith(voucherLine(''))) && <button type="button" className="button small" onClick={again}>Riordina</button>}
    </li>
  );
}
