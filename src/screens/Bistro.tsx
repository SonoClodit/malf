import { useMemo, useState } from 'react';
import { ChevronRight, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { BISTRO_GALLERY, ORDER_EMAIL } from '../data/content';
import { MENU, type Dish } from '../data/menu';
import { Sheet } from '../components/Sheet';

const baci = (n: number) => `${n} ${n === 1 ? 'bacio' : 'baci'}`;
const priceLabel = (dish: Dish, qty = 1) => dish.freeLabel || baci(dish.price * qty);

export function BistroScreen() {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [custom, setCustom] = useState<Dish[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [ordered, setOrdered] = useState(false);

  const dishes = useMemo(() => Object.fromEntries([...MENU.flatMap((s) => s.items), ...custom].map((d) => [d.id, d])), [custom]);
  const lines = Object.entries(cart).filter(([, qty]) => qty > 0).map(([id, qty]) => ({ dish: dishes[id], qty })).filter((l) => l.dish);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  const total = lines.reduce((sum, l) => sum + l.dish.price * l.qty, 0);
  const detail = detailId ? dishes[detailId] : undefined;

  const setQty = (id: string, qty: number) => {
    setOrdered(false);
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

  const order = () => {
    if (!count) return;
    const body = [
      'Nuovo ordine ricevuto da Malf – Solo per Te',
      '',
      'Dettagli ordine:',
      ...lines.map(({ dish, qty }) => `• ${qty > 1 ? `${qty}× ` : ''}${dish.name} — ${dish.freeLabel ? 'Gratis' : baci(dish.price * qty)}`),
      '',
      `Totale: ${baci(total)} 💋`,
      '',
      'Con amore ❤️',
    ].join('\n');
    const subject = `Nuovo ordine da Malf – ${baci(total)}`;
    window.location.href = `mailto:${ORDER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOrdered(true);
  };

  return (
    <div className="screen-inner bistro">
      <header className="bistro-hero">
        <div className="bistro-hero-image"><img src="/media/hands.jpeg" alt="Le nostre mani intrecciate" /></div>
        <span className="eyebrow">Malf · food & moments</span>
        <h1>Malf</h1>
        <p className="script">Solo per Te</p>
        <p>Una serata speciale preparata con amore.</p>
      </header>

      <section className="gallery" aria-label="Noi due">
        <h2>Noi due</h2>
        <div className="gallery-track">
          {BISTRO_GALLERY.map((photo) => (
            <div className="frame-wrap" key={photo.id} style={{ transform: `rotate(${photo.rotate})` }}>
              <div className={`frame ${photo.shape}`}><img src={`/media/p${photo.id}.jpeg`} alt={`Ricordo ${photo.id}`} loading="lazy" /></div>
            </div>
          ))}
        </div>
      </section>

      <nav className="chips" aria-label="Categorie">
        {MENU.map((section) => <a key={section.title} href={`#menu-${encodeURIComponent(section.title)}`}>{section.title}</a>)}
      </nav>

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

      <section className="card custom">
        <span className="eyebrow">Fuori menù</span>
        <h2>Aggiungi un piatto al volo</h2>
        <div className="custom-row">
          <input aria-label="Nome del piatto" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nome del piatto" />
          <input aria-label="Prezzo in baci" type="number" min="0" step="1" inputMode="numeric" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="Baci 💋" />
          <button type="button" className="pill-button small gold" disabled={!newName.trim() || newPrice === ''} onClick={addCustom}>Aggiungi</button>
        </div>
      </section>

      <section className="card order" id="ordine">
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
        <button type="button" className="order-button" disabled={!count} onClick={order}>
          <ShoppingBag size={18} /><span>Ordina la nostra serata · {count}</span><ChevronRight size={16} />
        </button>
        {ordered && <p className="order-done"><strong>Ordine pronto 💋</strong> Il conto è di {baci(total)}. Lo chef ti aspetta ❤️<small>Invia l’email per confermare la serata.</small></p>}
      </section>

      <footer className="bistro-footer">
        <p>Si informa la gentile cliente che il conto verrà saldato esclusivamente in baci e coccole. Non si accettano contanti né carte di credito.</p>
      </footer>

      {count > 0 && (
        <div className="order-float">
          <div><small>{count} {count === 1 ? 'piatto' : 'piatti'}</small><strong>💋 {baci(total)}</strong></div>
          <button type="button" className="pill-button small gold" onClick={() => document.getElementById('ordine')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Vedi ordine</button>
        </div>
      )}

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
    </div>
  );
}
