import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { fetchOrders, sendOrder, setOrderStatus, type Order, type OrderStatus } from '../lib/api';
import { navigate } from '../lib/router';
import { readJson, STORAGE, writeStorage } from '../lib/storage';
import { usePolling } from './poll';
import { useToast } from './toast';

export type CartLine = { id: string; name: string; price: number; qty: number };

type BistroState = {
  cart: CartLine[];
  count: number;
  total: number;
  setQty: (dish: { id: string; name: string; price: number }, qty: number) => void;
  addLines: (lines: CartLine[]) => void;
  orders: Order[];
  openOrders: Order[];
  ordersStatus: 'loading' | 'ready' | 'offline';
  sending: boolean;
  send: () => Promise<void>;
  redeem: (name: string) => Promise<boolean>;
  advance: (order: Order, status: OrderStatus) => Promise<void>;
};

const BistroContext = createContext<BistroState | null>(null);
export const useBistro = () => useContext(BistroContext)!;

const POLL_MS = 15_000;
const MAX_QTY = 99;
const MAX_LINES = 40;

const withQty = (cart: CartLine[], line: CartLine) => {
  const rest = cart.some((item) => item.id === line.id) ? cart.map((item) => (item.id === line.id ? line : item)) : [...cart, line];
  return rest.filter((item) => item.qty > 0).slice(0, MAX_LINES);
};

// Cart and orders live above the screens: they survive a change of room, and the cart survives closing the app.
export function BistroProvider({ room, children }: { room: string; children: ReactNode }) {
  const toast = useToast();
  const [cart, setCart] = useState<CartLine[]>(() => readJson<CartLine[]>(STORAGE.cart + room, []));
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersStatus, setOrdersStatus] = useState<BistroState['ordersStatus']>('loading');
  const [sending, setSending] = useState(false);
  const known = useRef<Order[] | null>(null);
  const pending = useRef(0);

  useEffect(() => writeStorage(STORAGE.cart + room, cart), [cart, room]);

  const show = (next: Order[]) => { known.current = next; setOrders(next); };

  // Tells this phone what the other one did.
  const announce = (next: Order[]) => {
    if (!known.current) return;
    const open = { onTap: () => navigate('/bistro/ordini') };
    for (const order of next) {
      const before = known.current.find((item) => item.id === order.id);
      if (!before) { toast('Nuovo ordine al Bistrot', open); return; }
      if (before.status !== order.status && order.status !== 'nuovo') { toast(order.status === 'servito' ? 'Ordine servito' : 'Ordine in preparazione', open); return; }
    }
  };

  const refresh = async () => {
    if (pending.current) return;
    try {
      const payload = await fetchOrders(room);
      if (pending.current) return;
      announce(payload.orders);
      show(payload.orders);
      setOrdersStatus('ready');
    } catch {
      setOrdersStatus('offline');
    }
  };
  usePolling(refresh, POLL_MS);

  const count = cart.reduce((sum, line) => sum + line.qty, 0);
  const total = cart.reduce((sum, line) => sum + line.price * line.qty, 0);

  const send = async () => {
    if (!cart.length || sending) return;
    setSending(true);
    pending.current += 1;
    try {
      const created = await sendOrder(room, cart.map(({ name, qty, price }) => ({ name, qty, price })));
      if (known.current) show([created, ...known.current]);
      else setOrders([created]);
      setCart([]);
      navigate('/bistro/ordini');
      toast('Ordine inviato 💋');
    } catch {
      toast('Ordine non inviato. I piatti sono ancora qui: riprova.', { tone: 'error' });
    } finally {
      pending.current -= 1;
      setSending(false);
    }
  };

  // A Christmas voucher: an order of one line, at no cost.
  const redeem = async (name: string) => {
    pending.current += 1;
    try {
      const created = await sendOrder(room, [{ name, qty: 1, price: 0 }]);
      if (known.current) show([created, ...known.current]);
      else setOrders([created]);
      return true;
    } catch {
      toast('Buono non riscattato. Controlla la connessione e riprova.', { tone: 'error' });
      return false;
    } finally {
      pending.current -= 1;
    }
  };

  const advance = async (order: Order, status: OrderStatus) => {
    const setStatus = (value: OrderStatus) => show((known.current ?? []).map((item) => (item.id === order.id ? { ...item, status: value } : item)));
    pending.current += 1;
    setStatus(status);
    try {
      await setOrderStatus(room, order.id, status);
    } catch {
      setStatus(order.status);
      toast('Stato non aggiornato. Riprova.', { tone: 'error' });
    } finally {
      pending.current -= 1;
    }
  };

  const openOrders = useMemo(() => orders.filter((order) => order.status !== 'servito'), [orders]);

  return (
    <BistroContext.Provider value={{
      cart, count, total, orders, openOrders, ordersStatus, sending, send, redeem, advance,
      setQty: ({ id, name, price }, qty) => setCart((current) => withQty(current, { id, name, price, qty: Math.min(qty, MAX_QTY) })),
      addLines: (lines) => setCart((current) => lines.reduce(withQty, current)),
    }}>
      {children}
    </BistroContext.Provider>
  );
}
