import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { glowFollow } from '../lib/glow';
import { Stagger } from '../components/Stagger';
import { CategoryBar } from '../components/CategoryBar';
import { MalfLogo } from '../components/MalfLogo';
import { BISTRO_GALLERY } from '../data/content';
import { MENU, type Dish } from '../data/menu';
import { Sheet } from '../components/Sheet';
import { fetchOrders, ORDER_STATUSES, sendOrder, setOrderStatus, type Order, type OrderStatus } from '../lib/api';
import { DEFAULT_ROOM_KEY, STORAGE } from '../lib/storage';
import { formatDate } from '../lib/time';

const baci = (n: number) => `${n} ${n === 1 ? 'bacio' : 'baci'}`;
const priceLabel = (dish: Dish, qty = 1) => dish.freeLabel || baci(dish.price * qty);
const POLL_MS = 10_000;
const HEARTS = ['💖', '🌹', '💕', '🌸', '💗', '🌷', '💘', '🌺', '❤️', '🌼'];

export function BistroScreen() {
  const room = localStorage.getItem(STORAGE.roomKey) || DEFAULT_ROOM_KEY;
  const [cart, setCart] = useState<Record<string, number>>({});
  const [custom, setCustom] = useState<Dish[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersError, setOrdersError] = useState(false);
  const [activeSection, setActiveSection] = useState(MENU[0].title);
  // A tapped category stays selected until the user scrolls by hand. Short sections at the end of the
  // menu can never reach the reading band, so the observer would otherwise jump to the last one.
  const pinned = useRef(false);

  // The category bar follows the section that is in the middle of the screen.
  useEffect(() => {
    const sections = MENU.map((section) => document.getElementById(`menu-${encodeURIComponent(section.title)}`)).filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver((entries) => {
      if (pinned.current) return;
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveSection(decodeURIComponent(entry.target.id.replace('menu-', '')));
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    sections.forEach((el) => observer.observe(el));
    // Any real user gesture releases the pin; the programmatic scroll of a tap does not fire these.
    const release = () => { pinned.current = false; };
    window.addEventListener('touchstart', release, { passive: true });
    window.addEventListener('wheel', release, { passive: true });
    window.addEventListener('pointerdown', release, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('touchstart', release);
      window.removeEventListener('wheel', release);
      window.removeEventListener('pointerdown', release);
    };
  }, []);

  const dishes = useMemo(() => Object.fromEntries([...MENU.flatMap((s) => s.items), ...custom].map((d) => [d.id, d])), [custom]);
  const lines = Object.entries(cart).filter(([, qty]) => qty > 0).map(([id, qty]) => ({ dish: dishes[id], qty })).filter((l) => l.dish);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  const total = lines.reduce((sum, l) => sum + l.dish.price * l.qty, 0);
  const detail = detailId ? dishes[detailId] : undefined;

  // Orders arrive in the app: both devices of the couple see the same list.
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const payload = await fetchOrders(room);
        if (alive) { setOrders(payload.orders); setOrdersError(false); }
      } catch {
        if (alive) setOrdersError(true);
      }
    };
    void load();
    const id = window.setInterval(load, POLL_MS);
    return () => { alive = false; window.clearInterval(id); };
  }, [room]);

  const setQty = (id: string, qty: number) => {
    setNotice(null);
    setCart((current) => {
      const next = { ...current };
      if (qty <= 0) delete next[id]; else next[id] = qty;
      return next;
    });
  };

  const addCustom = () => {
    const name = newName.trim();
    const price = Math.max(0, Math.floor(Number(newPrice)));
    if (!name || newPrice === '' || Number.isNaN(price)) return;
    const id = `custom-${Date.now()}`;
    setCustom((current) => [...current, { id, name, price, ...(price === 0 ? { freeLabel: 'Gratis' } : {}) }]);
    setQty(id, 1);
    setNewName('');
    setNewPrice('');
  };

  const order = async () => {
    if (!count || sending) return;
    setSending(true);
    setNotice(null);
    try {
      const created = await sendOrder(room, lines.map(({ dish, qty }) => ({ name: dish.name, qty, price: dish.price })));
      setOrders((current) => [created, ...current]);
      setCart({});
      setNotice({ kind: 'ok', text: `Ordine inviato 💋 Il conto è di ${baci(created.total)}. Lo chef ti aspetta ❤️` });
    } catch {
      setNotice({ kind: 'error', text: 'Ordine non inviato. La selezione è ancora qui: riprova tra un momento.' });
    } finally {
      setSending(false);
    }
  };

  const advance = async (orderId: string, status: OrderStatus) => {
    const previous = orders;
    setOrders((current) => current.map((o) => (o.id === orderId ? { ...o, status } : o)));
    try {
      await setOrderStatus(room, orderId, status);
    } catch {
      setOrders(previous);
      setOrdersError(true);
    }
  };

  const nextStatus = (status: OrderStatus): OrderStatus => ORDER_STATUSES[(ORDER_STATUSES.indexOf(status) + 1) % ORDER_STATUSES.length];

  return (
    <>
      <Stagger className="screen-inner bistro">
      <div className="float-hearts" data-static aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 8.3) % 100}%`, animationDelay: `${(i * 0.9) % 9}s`, animationDuration: `${11 + (i % 5) * 2}s`, fontSize: `${0.9 + (i % 4) * 0.35}rem` }}>{HEARTS[i % HEARTS.length]}</span>
        ))}
      </div>
      <header className="bistro-hero">
        <div className="bistro-hero-image"><img src="/media/hands.jpeg" alt="Le nostre mani intrecciate" /></div>
        <span className="eyebrow">Malf · food & moments</span>
        <MalfLogo variant="full" className="bistro-logo" title="MALF" />
        <p className="script">Solo per Te</p>
        <p>Una serata speciale preparata con amore.</p>
      </header>

      <section className="gallery" aria-label="Noi due">
        <h2>Noi due</h2>
        <div className="gallery-track">
          {BISTRO_GALLERY.map((photo) => (
            <div className="frame-wrap" key={photo.id}>
              <div className={`frame ${photo.shape}`}><img src={`/media/p${photo.id}.jpeg`} alt={`Ricordo ${photo.id}`} loading="lazy" /></div>
            </div>
          ))}
        </div>
      </section>


      <CategoryBar data-static
        titles={MENU.map((section) => section.title)}
        active={activeSection}
        onSelect={(title) => { pinned.current = true; setActiveSection(title); document.getElementById(`menu-${encodeURIComponent(title)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
      />
      {MENU.map((section) => (
        <section className="menu-section card" id={`menu-${encodeURIComponent(section.title)}`} key={section.title}>
          <h2>{section.title}</h2>
          {section.items.map((dish) => {
            const qty = cart[dish.id] || 0;
            return (
              <article className="dish" key={dish.id}>
                <button type="button" className="dish-main" onClick={() => setDetailId(dish.id)}>
                  <b>{dish.name}</b>
                  {dish.description && <p>{dish.description}</p>}
                  <strong>{priceLabel(dish)}</strong>
                </button>
                <div className="qty">
                  {dish.multiple ? (
                    <>
                      <button type="button" aria-label="Rimuovi uno" disabled={!qty} onClick={() => setQty(dish.id, qty - 1)}><Minus size={14} /></button>
                      <span>{qty}</span>
                      <button type="button" aria-label="Aggiungi uno" onClick={() => setQty(dish.id, qty + 1)}><Plus size={14} /></button>
                    </>
                  ) : (
                    <button type="button" className={qty ? 'selected' : ''} aria-label={qty ? 'Rimuovi dalla selezione' : 'Aggiungi alla selezione'} onClick={() => setQty(dish.id, qty ? 0 : 1)}>
                      {qty ? '✓' : <Plus size={14} />}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      ))}

      <section className="card glow custom" onPointerMove={glowFollow}>
        <span className="eyebrow">Fuori menù</span>
        <h2>Aggiungi un piatto al volo</h2>
        <div className="custom-row">
          <input aria-label="Nome del piatto" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nome del piatto" />
          <input aria-label="Prezzo in baci" type="number" min="0" step="1" inputMode="numeric" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="Baci 💋" />
          <button type="button" className="pill-button small gold" disabled={!newName.trim() || newPrice === ''} onClick={addCustom}>Aggiungi</button>
        </div>
      </section>

      <section className="card glow order" id="ordine" onPointerMove={glowFollow}>
        <span className="eyebrow">La nostra serata</span>
        <h2>Il tuo ordine</h2>
        {!lines.length ? (
          <p className="empty-line">Scegli qualcosa dal menù per comporre la serata.</p>
        ) : lines.map(({ dish, qty }) => (
          <div className="order-line" key={dish.id}>
            <span>{qty > 1 ? `${qty}× ` : ''}{dish.name}</span>
            <b>{priceLabel(dish, qty)}</b>
            <button type="button" aria-label={`Rimuovi ${dish.name}`} onClick={() => setQty(dish.id, 0)}><X size={14} /></button>
          </div>
        ))}
        <div className="order-total"><span>Totale</span><strong>💋 {baci(total)}</strong></div>
        <button type="button" className="order-button" disabled={!count || sending} onClick={() => void order()}>
          <ShoppingBag size={18} /><span>{sending ? 'Invio in corso…' : `Invia la nostra serata · ${count}`}</span><ChevronRight size={16} />
        </button>
        {notice && <p className={notice.kind === 'ok' ? 'order-done' : 'notice'} role="status">{notice.text}</p>}
      </section>

      <section className="card glow kitchen" aria-label="Ordini ricevuti" onPointerMove={glowFollow}>
        <span className="eyebrow">In cucina</span>
        <h2>Gli ordini</h2>
        {ordersError && <p className="notice">Ordini non aggiornati: riprovo tra poco.</p>}
        {orders.length === 0 && !ordersError && <p className="empty-line">Nessuna serata ordinata ancora.</p>}
        {orders.map((o) => (
          <article className={`ticket status-${o.status.replace(' ', '-')}`} key={o.id}>
            <div className="ticket-head">
              <b>{formatDate(o.createdAt)}</b>
              <button type="button" className="pill-button small" onClick={() => void advance(o.id, nextStatus(o.status))}>{o.status}</button>
            </div>
            <ul>
              {o.lines.map((line, i) => <li key={i}><span>{line.qty > 1 ? `${line.qty}× ` : ''}{line.name}</span><b>{line.price === 0 ? 'Gratis' : baci(line.price * line.qty)}</b></li>)}
            </ul>
            <div className="ticket-total"><span>Totale</span><strong>💋 {baci(o.total)}</strong></div>
          </article>
        ))}
      </section>

      <footer className="bistro-footer">
        <p>Si informa la gentile cliente che il conto verrà saldato esclusivamente in baci e coccole. Non si accettano contanti né carte di credito.</p>
      </footer>

      {count > 0 && (
        <div className="order-float" data-static>
          <div><small>{count} {count === 1 ? 'piatto' : 'piatti'}</small><strong>💋 {baci(total)}</strong></div>
          <button type="button" className="pill-button small gold" onClick={() => document.getElementById('ordine')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Vedi ordine</button>
        </div>
      )}

      </Stagger>


      <Sheet open={detail !== undefined} onClose={() => setDetailId(null)} label={detail?.name ?? 'Dettaglio piatto'}>
        {detail && (
          <>
            <span className="eyebrow">Dal nostro menù</span>
            <h2>{detail.name}</h2>
            <p>{detail.description || 'Una piccola sorpresa da aggiungere alla serata.'}</p>
            <strong className="sheet-price">{priceLabel(detail)}</strong>
            <div className="sheet-actions">
              <button type="button" className="pill-button" onClick={() => setDetailId(null)}>Chiudi</button>
              <button type="button" className="pill-button gold" onClick={() => { setQty(detail.id, (cart[detail.id] || 0) + 1); setDetailId(null); }}>Aggiungi alla serata</button>
            </div>
          </>
        )}
      </Sheet>
    </>
  );
}
