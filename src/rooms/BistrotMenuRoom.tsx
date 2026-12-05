import { useMemo, useState } from 'react';
import { Plus, Minus, ShoppingBag, ChevronRight, X } from 'lucide-react';
import { MENU, type Dish } from '../data/menu';

const gallery = [1, 2, 3, 4, 5, 6];

export function BistrotMenuRoom() {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [detail, setDetail] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [customDishes, setCustomDishes] = useState<Dish[]>([]);
  const [ordered, setOrdered] = useState(false);
  const dishes = useMemo(() => Object.fromEntries([...MENU.flatMap((section) => section.items), ...customDishes].map((dish) => [dish.id, dish])), [customDishes]);
  const lines = Object.entries(cart).filter(([, qty]) => qty > 0).map(([id, qty]) => ({ dish: dishes[id], qty })).filter((line) => line.dish);
  const count = lines.reduce((total, line) => total + line.qty, 0);
  const total = lines.reduce((sum, line) => sum + line.dish.price * line.qty, 0);

  const setQty = (id: string, qty: number) => {
    setOrdered(false);
    setCart((current) => {
      const next = { ...current };
      if (qty <= 0) delete next[id]; else next[id] = qty;
      return next;
    });
  };
  const toggle = (id: string) => setQty(id, cart[id] ? 0 : 1);
  const addCustom = () => {
    const name = newName.trim();
    const price = Math.floor(Number(newPrice));
    if (!name || newPrice === '' || !Number.isFinite(price) || price < 0) return;
    const id = `custom-${Date.now()}`;
    const dish: Dish = { id, name, price, ...(price === 0 ? { freeLabel: 'Gratis' } : {}) };
    setCustomDishes((current) => [...current, dish]);
    setQty(id, 1);
    setNewName('');
    setNewPrice('');
  };
  const order = () => {
    if (!count) return;
    const subject = `Nuovo ordine da Malf – ${total} ${total === 1 ? 'bacio' : 'baci'}`;
    const body = [
      'Nuovo ordine ricevuto da Malf – Solo per Te',
      '',
      'Dettagli ordine:',
      ...lines.map(({ dish, qty }) => `• ${qty > 1 ? `${qty}× ` : ''}${dish.name} — ${dish.freeLabel ? 'Gratis' : `${dish.price * qty} ${dish.price * qty === 1 ? 'bacio' : 'baci'}`}`),
      '',
      `Totale: ${total} ${total === 1 ? 'bacio' : 'baci'} 💋`,
      '',
      'Con amore ❤️',
    ].join('\n');
    window.location.href = `mailto:malfsoloperte@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOrdered(true);
  };

  return (
    <div className="room-scroll">
      <header className="bistro-hero">
        <img src="/media/hands.jpeg" alt="Le nostre mani intrecciate" />
        <div><span className="eyebrow">MALF · FOOD & MOMENTS</span><h1>La nostra <em>tavola.</em></h1><p>Una serata speciale preparata con amore.</p></div>
      </header>
      <section className="bistro-gallery">
        <div className="section-kicker">PICCOLI MOMENTI <span>LA NOSTRA GALLERIA</span></div>
        <div className="bistro-gallery-track">{gallery.map((number) => <img key={number} src={`/media/p${number}.jpeg`} alt={`Ricordo MALF ${number}`} loading="lazy" />)}</div>
      </section>
      <nav className="category-strip" aria-label="Categorie del menu">{MENU.map((section) => <a key={section.title} href={`#menu-${encodeURIComponent(section.title)}`}>{section.title}</a>)}</nav>
      {MENU.map((section) => <section className="menu-section" id={`menu-${section.title}`} key={section.title}>
        <h2>{section.title}</h2>
        <div className="dish-grid">{section.items.map((dish) => {
          const qty = cart[dish.id] || 0;
          return <article className="dish-card" key={dish.id} onClick={() => setDetail(dish.id)}>
            <div><h3>{dish.name}</h3>{dish.description && <p>{dish.description}</p>}<strong>{dish.freeLabel || `${dish.price} ${dish.price === 1 ? 'bacio' : 'baci'}`}</strong></div>
            <div className="qty-control" onClick={(event) => event.stopPropagation()}>
              {dish.multiple ? <><button aria-label="Rimuovi uno" disabled={!qty} onClick={() => setQty(dish.id, qty - 1)}><Minus size={14} /></button><b>{qty}</b><button aria-label="Aggiungi uno" onClick={() => setQty(dish.id, qty + 1)}><Plus size={14} /></button></> : <button aria-label={qty ? 'Rimuovi dalla selezione' : 'Aggiungi alla selezione'} onClick={() => toggle(dish.id)}>{qty ? '✓' : <Plus size={14} />}</button>}
            </div>
          </article>;
        })}</div>
      </section>)}
      <section className="custom-dish-panel"><span className="eyebrow">FUORI MENÙ</span><h2>Aggiungi un piatto al volo</h2>
        <div className="custom-dish-row"><input value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="Nome del piatto" aria-label="Nome del piatto" /><input type="number" min="0" step="1" value={newPrice} onChange={(event) => setNewPrice(event.target.value)} placeholder="Baci 💋" aria-label="Prezzo in baci" /><button onClick={addCustom} disabled={!newName.trim() || newPrice === ''}>Aggiungi</button></div>
      </section>
      <section className="order-summary" id="bistro-order-summary"><span className="eyebrow">LA NOSTRA SERATA</span><h2>Il tuo ordine</h2>
        {!lines.length ? <p className="empty-state">Scegli qualcosa dal menù per comporre la serata.</p> : lines.map(({ dish, qty }) => <div className="summary-line" key={dish.id}><span>{qty > 1 ? `${qty}× ` : ''}{dish.name}</span><b>{dish.freeLabel || `${dish.price * qty} ${dish.price * qty === 1 ? 'bacio' : 'baci'}`}</b><button aria-label={`Rimuovi ${dish.name}`} onClick={() => setQty(dish.id, 0)}><X size={14} /></button></div>)}
        <div className="summary-total"><span>Totale</span><strong>💋 {total} {total === 1 ? 'bacio' : 'baci'}</strong></div>
        <button className="order-bar" disabled={!count} onClick={order}><ShoppingBag size={18} /><span>Ordina la nostra serata · {count}</span><b>{total} baci</b><ChevronRight size={16} /></button>
        {ordered && <p className="order-confirmation">La tua email è pronta. Ti basta inviarla per confermare la serata ❤️</p>}
      </section>
      <footer className="bistro-footer"><p>Si informa la gentile cliente che il conto verrà saldato esclusivamente in baci e coccole. Non si accettano contanti né carte di credito.</p><span>💋</span></footer>
      {count > 0 && <div className="bistro-order-float"><div><small>{count} {count === 1 ? 'piatto' : 'piatti'}</small><strong>💋 {total} {total === 1 ? 'bacio' : 'baci'}</strong></div><button onClick={() => document.getElementById('bistro-order-summary')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Vedi ordine <ChevronRight size={15} /></button></div>}
      {detail && <div className="sheet-backdrop" onClick={() => setDetail(null)}><div className="sheet" onClick={(event) => event.stopPropagation()}>
        <button className="sheet-close" onClick={() => setDetail(null)}>Chiudi</button><span className="eyebrow">DAL NOSTRO MENÙ</span><h2>{dishes[detail]?.name}</h2><p>{dishes[detail]?.description || 'Una piccola sorpresa da aggiungere alla serata.'}</p><strong>{dishes[detail]?.freeLabel || `${dishes[detail]?.price} baci`}</strong><button className="gold-button" onClick={() => { setQty(detail, (cart[detail] || 0) + 1); setDetail(null); }}>Aggiungi alla serata</button>
      </div></div>}
    </div>
  );
}
