import { useMemo, useState } from 'react';
import { Plus, Minus, ShoppingBag, ChevronRight, X } from 'lucide-react';
import { MENU, type Dish } from '../data/menu';

const ROMANCE_ICONS = ["💖", "🌹", "💕", "🌸", "💗", "🌷", "💘", "🌺", "❤️", "🌼"];
const gallery = [
  { id: 1, shape: 'frame-heart', rotate: '-3deg' },
  { id: 2, shape: 'frame-circle', rotate: '2deg' },
  { id: 3, shape: 'frame-blob', rotate: '-2deg' },
  { id: 4, shape: 'frame-heart', rotate: '3deg' },
  { id: 5, shape: 'frame-arch', rotate: '-2deg' },
  { id: 6, shape: 'frame-hexagon', rotate: '2deg' },
];

function FloatingRomance() {
  const items = Array.from({ length: 22 }, (_, i) => {
    const icon = ROMANCE_ICONS[i % ROMANCE_ICONS.length];
    const left = `${(i * 4.7) % 100}%`;
    const delay = `${(i * 0.8) % 14}s`;
    const duration = `${12 + ((i * 1.3) % 10)}s`;
    const size = `${1 + ((i * 0.17) % 1.4)}rem`;
    const drift = `${((i % 5) - 2) * 30}px`;
    return <span key={i} aria-hidden="true" style={{ ['--left' as string]: left, ['--delay' as string]: delay, ['--duration' as string]: duration, ['--size' as string]: size, ['--drift' as string]: drift }}>{icon}</span>;
  });
  return <div className="floating-romance" aria-hidden="true">{items}</div>;
}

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
    const rawPrice = Number(newPrice);
    if (!name || newPrice === '' || Number.isNaN(rawPrice)) return;
    const price = Math.max(0, Math.floor(rawPrice));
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
    <div className="room-scroll bistro-room">
      <FloatingRomance />
      <header className="bistro-hero soft-fade-in">
        <div className="bistro-hero-image"><img src="/media/hands.jpeg" alt="Le nostre mani intrecciate con i tatuaggi a forma di cuore" /><span className="heartbeat">💖</span><span className="heartbeat rose">🌹</span></div>
        <div className="bistro-hero-copy"><span className="eyebrow">MALF · FOOD & MOMENTS</span><h1>Malf</h1><p className="bistro-hero-sub">Solo per Te</p><p>Una serata speciale preparata con amore.</p><span className="bistro-table-title">La nostra tavola.</span></div>
      </header>
      <section className="bistro-gallery">
        <div className="bistro-gallery-heading"><h2>Noi Due</h2><p>Qualche ricordo, incorniciato nel cuore.</p></div>
        <div className="bistro-gallery-track">{gallery.map((photo) => <div className="photo-frame-wrapper" key={photo.id} style={{ transform: `rotate(${photo.rotate})` }}><div className={`photo-frame ${photo.shape}`}><img src={`/media/p${photo.id}.jpeg`} alt={`Noi due – ricordo ${photo.id}`} loading="lazy" /></div></div>)}</div>
        <div className="bistro-gallery-heart heartbeat">💖</div>
      </section>
      <nav className="category-strip" aria-label="Categorie del menu">{MENU.map((section) => <a key={section.title} href={`#menu-${encodeURIComponent(section.title)}`}>{section.title}</a>)}</nav>
      {MENU.map((section, sectionIndex) => <div key={section.title}>
        <section className="menu-section" id={`menu-${section.title}`}>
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
        </section>
        {sectionIndex < MENU.length - 1 && <div className="menu-separator" aria-hidden="true">❧</div>}
      </div>)}
      <section className="custom-dish-panel"><span className="eyebrow">FUORI MENÙ</span><h2>Aggiungi un piatto al volo</h2>
        <div className="custom-dish-row"><input value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="Nome del piatto" aria-label="Nome del piatto" /><input type="number" min="0" step="1" value={newPrice} onChange={(event) => setNewPrice(event.target.value)} placeholder="Baci 💋" aria-label="Prezzo in baci" /><button onClick={addCustom} disabled={!newName.trim() || newPrice === ''}>Aggiungi</button></div>
      </section>
      <section className="order-summary" id="bistro-order-summary"><span className="eyebrow">LA NOSTRA SERATA</span><h2>Il tuo ordine</h2>
        {!lines.length ? <p className="empty-state">Scegli qualcosa dal menù per comporre la serata.</p> : lines.map(({ dish, qty }) => <div className="summary-line" key={dish.id}><span>{qty > 1 ? `${qty}× ` : ''}{dish.name}</span><b>{dish.freeLabel || `${dish.price * qty} ${dish.price * qty === 1 ? 'bacio' : 'baci'}`}</b><button aria-label={`Rimuovi ${dish.name}`} onClick={() => setQty(dish.id, 0)}><X size={14} /></button></div>)}
        <div className="summary-total"><span>Totale</span><strong>💋 {total} {total === 1 ? 'bacio' : 'baci'}</strong></div>
        <button className="order-bar" disabled={!count} onClick={order}><ShoppingBag size={18} /><span>Ordina la nostra serata · {count}</span><b>{total} baci</b><ChevronRight size={16} /></button>
        {ordered && <p className="order-confirmation"><strong>Ordine pronto 💋</strong><br />Il conto è di {total} {total === 1 ? 'bacio' : 'baci'}. Lo chef ti aspetta. ❤️<small>Invia l'email per confermare la serata.</small></p>}
      </section>
      <footer className="bistro-footer"><p>Si informa la gentile cliente che il conto verrà saldato esclusivamente in baci e coccole. Non si accettano contanti né carte di credito.</p><span>💋</span></footer>
      {count > 0 && <div className="bistro-order-float"><div><small>{count} {count === 1 ? 'piatto' : 'piatti'}</small><strong>💋 {total} {total === 1 ? 'bacio' : 'baci'}</strong></div><button onClick={() => document.getElementById('bistro-order-summary')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Vedi ordine <ChevronRight size={15} /></button></div>}
      {detail && <div className="sheet-backdrop" onClick={() => setDetail(null)}><div className="sheet" onClick={(event) => event.stopPropagation()}>
        <button className="sheet-close" onClick={() => setDetail(null)}>Chiudi</button><span className="eyebrow">DAL NOSTRO MENÙ</span><h2>{dishes[detail]?.name}</h2><p>{dishes[detail]?.description || 'Una piccola sorpresa da aggiungere alla serata.'}</p><strong>{dishes[detail]?.freeLabel || `${dishes[detail]?.price} baci`}</strong><button className="gold-button" onClick={() => { setQty(detail, (cart[detail] || 0) + 1); setDetail(null); }}>Aggiungi alla serata</button>
      </div></div>}
    </div>
  );
}
