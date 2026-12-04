import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import handsAsset from "@/assets/hands.jpeg";
import p1 from "@/assets/gallery/p1.jpeg";
import p2 from "@/assets/gallery/p2.jpeg";
import p3 from "@/assets/gallery/p3.jpeg";
import p4 from "@/assets/gallery/p4.jpeg";
import p5 from "@/assets/gallery/p5.jpeg";
import p6 from "@/assets/gallery/p6.jpeg";

const GALLERY = [
  { src: p1, shape: "frame-heart", rotate: "-3deg" },
  { src: p2, shape: "frame-circle", rotate: "2deg" },
  { src: p3, shape: "frame-blob", rotate: "-2deg" },
  { src: p4, shape: "frame-heart", rotate: "3deg" },
  { src: p5, shape: "frame-arch", rotate: "-2deg" },
  { src: p6, shape: "frame-hexagon", rotate: "2deg" },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Malf – Solo per Te" },
      { name: "description", content: "Una serata speciale preparata con amore." },
      { property: "og:title", content: "Malf – Solo per Te" },
      { property: "og:description", content: "Una serata speciale preparata con amore." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Malf – Solo per Te" },
      { name: "twitter:description", content: "Una serata speciale preparata con amore." },
    ],
  }),
  component: Index,
});

const ROMANCE_ICONS = ["💖", "🌹", "💕", "🌸", "💗", "🌷", "💘", "🌺", "❤️", "🌼"];

function FloatingRomance() {
  const items = Array.from({ length: 22 }, (_, i) => {
    const icon = ROMANCE_ICONS[i % ROMANCE_ICONS.length];
    const left = `${(i * 4.7) % 100}%`;
    const delay = `${(i * 0.8) % 14}s`;
    const duration = `${12 + ((i * 1.3) % 10)}s`;
    const size = `${1 + ((i * 0.17) % 1.4)}rem`;
    const drift = `${((i % 5) - 2) * 30}px`;
    return (
      <span
        key={i}
        aria-hidden="true"
        style={{
          ["--left" as string]: left,
          ["--delay" as string]: delay,
          ["--duration" as string]: duration,
          ["--size" as string]: size,
          ["--drift" as string]: drift,
        }}
      >
        {icon}
      </span>
    );
  });
  return <div className="floating-romance" aria-hidden="true">{items}</div>;
}

type Dish = {
  id: string;
  name: string;
  description?: string;
  price: number;
  freeLabel?: string;
  multiple?: boolean;
};

type Section = { title: string; items: Dish[] };

const MENU: Section[] = [
  {
    title: "Per iniziare",
    items: [
      { id: "provoline", name: "Provoline Affumicate", description: "Provoline affumicate servite calde.", price: 2 },
      { id: "bruschette", name: "Bruschette dello Chef", description: "Pane croccante con datterini freschi, burrata e basilico.", price: 3 },
      { id: "tagliere", name: "Tagliere Italiano", description: "Selezione di salumi, formaggi, olive e taralli.", price: 5 },
    ],
  },
  {
    title: "Primi",
    items: [
      { id: "carbonara", name: "Carbonara Classica", description: "Guanciale croccante, crema di tuorlo, pecorino romano e pepe nero.", price: 8 },
      { id: "orecchiette", name: "Orecchiette alla Positanese", description: "Salsiccia, datterini, burrata e stracciatella.", price: 9 },
      { id: "gnocchetti", name: "Gnocchetti dello Chef", description: "Crema di zucchine, guanciale croccante, burrata e stracciatella.", price: 9 },
      { id: "trofie", name: "Trofie al Pesto", description: "Pesto di basilico, burrata, granella di pistacchio e scorza di limone.", price: 8 },
      { id: "risotto-zafferano", name: "Risotto allo Zafferano e Salsiccia", description: "Riso Carnaroli mantecato allo zafferano con salsiccia sgranata e rosolata.", price: 9 },
      { id: "risotto-gorgonzola", name: "Risotto Gorgonzola e Noci", description: "Cremoso risotto al gorgonzola DOP con granella di noci tostate.", price: 8 },
    ],
  },
  {
    title: "Secondi",
    items: [
      { id: "smash-burger", name: "Smash Burger Speciale", description: "Bun morbido, hamburger succoso, uovo al tegamino, cheddar fuso, bacon croccante, pomodorini, insalata fresca e salsa BBQ.", price: 10 },
      { id: "pollo-limone", name: "Pollo al Limone e Rosmarino", description: "Bocconcini di petto di pollo morbidi dorati in padella con crema al limone e rosmarino.", price: 7 },
      { id: "cotoletta", name: "Cotoletta alla Milanese", description: "Petto di pollo panato super croccante servito con contorno di patatine.", price: 7 },
      { id: "frittata", name: "Frittata Ricca Primavera", description: "Morbida frittata con zucchine, provola filante e pomodorini.", price: 6 },
      { id: "involtini", name: "Involtini Filanti", description: "Fettine di carne farcite con prosciutto cotto e formaggio fuso.", price: 8 },
    ],
  },
  {
    title: "Dolci",
    items: [
      { id: "tiramisu", name: "Tiramisù", price: 5 },
      { id: "fragole", name: "Fragole e Cioccolato", price: 4 },
      { id: "gelato", name: "Gelato con Topping a scelta", price: 3 },
    ],
  },
  {
    title: "Bevande",
    items: [
      { id: "acqua", name: "Acqua Naturale o Frizzante", price: 0, freeLabel: "Gratis" },
      { id: "bibita", name: "Bibita", price: 1 },
      { id: "vino", name: "Calice di vino", price: 2 },
    ],
  },
  {
    title: "Menù Degustazione",
    items: [
      { id: "degustazione", name: '"Mi affido allo Chef"', description: "Lascia scegliere tutto allo chef.", price: 20 },
    ],
  },
  {
    title: "Extra",
    items: [
      { id: "abbraccio", name: "Abbraccio di 30 secondi", price: 1, multiple: true },
      { id: "mano", name: "Mano nella mano durante il film", price: 2, multiple: true },
      { id: "massaggio", name: "Massaggio di 15 minuti", price: 8, multiple: true },
      { id: "imboccata", name: "Dolce condiviso con imboccata dello chef", price: 5, multiple: true },
      { id: "bonus", name: "Bacio Bonus (utilizzabile una sola volta)", price: 0, freeLabel: "Gratis" },
    ],
  },
];

const ALL_DISHES: Record<string, Dish> = Object.fromEntries(
  MENU.flatMap((s) => s.items).map((d) => [d.id, d]),
);

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="font-[family-name:'Cormorant_Garamond'] text-2xl font-bold tracking-widest uppercase text-primary text-center mb-6">
      {children}
    </h3>
  );
}

function PriceLabel({ dish }: { dish: Dish }) {
  return (
    <span className="inline-flex items-center gap-1 text-primary whitespace-nowrap">
      <span aria-hidden="true">💋</span>
      <span className="font-semibold">
        {dish.freeLabel ? dish.freeLabel : `${dish.price} ${dish.price === 1 ? "bacio" : "baci"}`}
      </span>
    </span>
  );
}

function ToggleSelect({
  selected,
  onToggle,
}: {
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={selected ? "Rimuovi dalla selezione" : "Aggiungi alla selezione"}
      className={`w-10 h-10 rounded-full border-2 flex items-center justify-center text-lg transition ${
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-primary/40 text-primary hover:bg-primary/10"
      }`}
    >
      {selected ? "✓" : "+"}
    </button>
  );
}

function QtyControl({
  qty,
  onInc,
  onDec,
}: {
  qty: number;
  onInc: () => void;
  onDec: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onDec}
        disabled={qty === 0}
        aria-label="Rimuovi uno"
        className="w-10 h-10 rounded-full border-2 border-primary/40 text-primary flex items-center justify-center text-lg transition hover:bg-primary/10 disabled:opacity-30 disabled:cursor-not-allowed"
      >
        −
      </button>
      <span className={`min-w-[1.5rem] text-center font-semibold ${qty > 0 ? "text-primary" : "text-muted-foreground"}`}>
        {qty}
      </span>
      <button
        type="button"
        onClick={onInc}
        aria-label="Aggiungi uno"
        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center text-lg transition ${
          qty > 0
            ? "border-primary bg-primary text-primary-foreground"
            : "border-primary/40 text-primary hover:bg-primary/10"
        }`}
      >
        +
      </button>
    </div>
  );
}

function DishRow({
  dish,
  qty,
  onToggle,
  onInc,
  onDec,
}: {
  dish: Dish;
  qty: number;
  onToggle: () => void;
  onInc: () => void;
  onDec: () => void;
}) {
  const selected = qty > 0;
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 py-4 border-b border-border last:border-b-0 transition-colors ${
        selected ? "bg-primary/5 rounded-lg px-3 -mx-3" : ""
      }`}
    >
      <div className="flex-1">
        <h4 className="font-[family-name:'Cormorant_Garamond'] text-xl font-semibold tracking-wide text-foreground">
          {dish.name}
        </h4>
        {dish.description && (
          <p className="mt-1 text-base italic text-muted-foreground leading-relaxed">
            {dish.description}
          </p>
        )}
        <div className="mt-2">
          <PriceLabel dish={dish} />
        </div>
      </div>
      <div className="sm:pl-6 sm:shrink-0 sm:pt-1">
        {dish.multiple ? (
          <QtyControl qty={qty} onInc={onInc} onDec={onDec} />
        ) : (
          <ToggleSelect selected={selected} onToggle={onToggle} />
        )}
      </div>
    </div>
  );
}

function Separator() {
  return (
    <div className="flex items-center justify-center gap-3 my-10">
      <div className="h-px flex-1 max-w-24 bg-border" />
      <span className="text-primary text-lg" aria-hidden="true">❧</span>
      <div className="h-px flex-1 max-w-24 bg-border" />
    </div>
  );
}

function Index() {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [ordered, setOrdered] = useState(false);
  const [customDishes, setCustomDishes] = useState<Dish[]>([]);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");

  const dishes: Record<string, Dish> = useMemo(
    () => ({ ...ALL_DISHES, ...Object.fromEntries(customDishes.map((d) => [d.id, d])) }),
    [customDishes],
  );

  const addCustomDish = () => {
    const name = newName.trim();
    const price = Math.max(0, Math.floor(Number(newPrice)));
    if (!name || Number.isNaN(price)) return;
    const id = `custom-${Date.now()}`;
    const dish: Dish = {
      id,
      name,
      price,
      ...(price === 0 ? { freeLabel: "Gratis" } : {}),
    };
    setOrdered(false);
    setCustomDishes((d) => [...d, dish]);
    setCart((c) => ({ ...c, [id]: 1 }));
    setNewName("");
    setNewPrice("");
  };

  const toggle = (id: string) => {
    setOrdered(false);
    setCart((c) => {
      const next = { ...c };
      if (next[id]) delete next[id];
      else next[id] = 1;
      return next;
    });
  };

  const inc = (id: string) => {
    setOrdered(false);
    setCart((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));
  };

  const dec = (id: string) => {
    setOrdered(false);
    setCart((c) => {
      const next = { ...c };
      const cur = next[id] ?? 0;
      if (cur <= 1) delete next[id];
      else next[id] = cur - 1;
      return next;
    });
  };

  const { totalKisses, totalItems, lines } = useMemo(() => {
    let totalKisses = 0;
    let totalItems = 0;
    const lines: { dish: Dish; qty: number; subtotal: number }[] = [];
    for (const id of Object.keys(cart)) {
      const dish = dishes[id];
      if (!dish) continue;
      const qty = cart[id];
      totalKisses += dish.price * qty;
      totalItems += qty;
      lines.push({ dish, qty, subtotal: dish.price * qty });
    }
    return { totalKisses, totalItems, lines };
  }, [cart, dishes]);

  const hasSelection = totalItems > 0;

  return (
    <div className="min-h-screen bg-background relative">
      <FloatingRomance />
      <main className="max-w-2xl mx-auto px-6 py-16 md:py-24 pb-40 relative z-10">
        {/* Header */}
        <header className="text-center mb-16 soft-fade-in">
          <div className="relative mx-auto mb-8 w-56 h-56 md:w-72 md:h-72">
            <div className="absolute inset-0 rounded-full bg-primary/10 blur-2xl" aria-hidden="true" />
            <img
              src={handsAsset}
              alt="Le nostre mani intrecciate con i tatuaggi a forma di cuore"
              className="relative w-full h-full object-cover rounded-full border-4 border-primary/30 shadow-2xl"
            />
            <span aria-hidden="true" className="absolute -top-2 -right-2 text-3xl heartbeat">💖</span>
            <span aria-hidden="true" className="absolute -bottom-2 -left-2 text-2xl heartbeat" style={{ animationDelay: "0.6s" }}>🌹</span>
          </div>
          <h1 className="font-[family-name:'Cormorant_Garamond'] text-5xl md:text-6xl font-bold tracking-tight text-primary mb-3">
            Malf
          </h1>
          <p className="font-[family-name:'Cormorant_Garamond'] text-lg md:text-xl italic tracking-wide text-muted-foreground">
            Solo per Te
          </p>
          <p className="mt-4 text-base text-muted-foreground">
            Una serata speciale preparata con amore.
          </p>
        </header>

        {MENU.map((section, idx) => (
          <div key={section.title}>
            <section
              className={
                section.title === "Menù Degustazione"
                  ? "bg-card border border-border rounded-xl p-6 md:p-8"
                  : undefined
              }
            >
              <SectionTitle>{section.title}</SectionTitle>
              {section.items.map((dish) => {
                const qty = cart[dish.id] ?? 0;
                return (
                  <DishRow
                    key={dish.id}
                    dish={dish}
                    qty={qty}
                    onToggle={() => toggle(dish.id)}
                    onInc={() => inc(dish.id)}
                    onDec={() => dec(dish.id)}
                  />
                );
              })}
            </section>
            {idx < MENU.length - 1 && <Separator />}
          </div>
        ))}

        <Separator />

        {/* Riepilogo ordine */}
        <section id="riepilogo" className="scroll-mt-6">
          <SectionTitle>Il tuo ordine</SectionTitle>
          {/* Aggiunta rapida di un piatto */}
          <div className="bg-card border border-border rounded-xl p-5 md:p-6 mb-6">
            <p className="text-sm uppercase tracking-widest text-muted-foreground mb-3">
              Aggiungi un piatto al volo
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nome del piatto"
                aria-label="Nome del piatto"
                className="flex-1 bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
              />
              <div className="flex gap-3">
                <input
                  type="number"
                  min={0}
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="Baci 💋"
                  aria-label="Prezzo in baci"
                  className="w-28 bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={addCustomDish}
                  disabled={!newName.trim() || newPrice === ""}
                  className="bg-primary text-primary-foreground font-semibold px-5 py-3 rounded-lg shadow hover:opacity-90 active:scale-[0.99] transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Aggiungi
                </button>
              </div>
            </div>
          </div>
          {!hasSelection ? (
            <p className="text-center text-base italic text-muted-foreground">
              Tocca <span className="text-primary font-semibold">+</span> accanto a un piatto per aggiungerlo.
            </p>
          ) : (
            <div className="bg-card border border-border rounded-xl p-5 md:p-6">
              <ul className="divide-y divide-border">
                {lines.map(({ dish, qty, subtotal }) => (
                  <li key={dish.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="flex-1">
                      <p className="font-[family-name:'Cormorant_Garamond'] text-lg text-foreground">
                        {qty > 1 ? `${qty}× ` : ""}{dish.name}
                      </p>
                    </div>
                    <div className="text-primary font-semibold whitespace-nowrap">
                      {dish.freeLabel ? "💋 Gratis" : `💋 ${subtotal}`}
                    </div>
                    {dish.id.startsWith("custom-") && (
                      <button
                        type="button"
                        onClick={() => toggle(dish.id)}
                        aria-label={`Rimuovi ${dish.name}`}
                        className="text-muted-foreground hover:text-primary transition text-lg leading-none"
                      >
                        ✕
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <div className="mt-5 pt-5 border-t border-border flex items-center justify-between">
                <span className="font-[family-name:'Cormorant_Garamond'] text-xl uppercase tracking-widest text-foreground">
                  Totale
                </span>
                <span className="text-2xl font-bold text-primary">
                  💋 {totalKisses} {totalKisses === 1 ? "bacio" : "baci"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const subject = `Nuovo ordine da Malf – ${totalKisses} ${totalKisses === 1 ? "bacio" : "baci"}`;
                  const bodyLines = [
                    "Nuovo ordine ricevuto da Malf – Solo per Te",
                    "",
                    "Dettagli ordine:",
                    ...lines.map(({ dish, qty, subtotal }) => `• ${qty > 1 ? `${qty}× ` : ""}${dish.name} — ${dish.freeLabel ? "Gratis" : `${subtotal} ${subtotal === 1 ? "bacio" : "baci"}`}`),
                    "",
                    `Totale: ${totalKisses} ${totalKisses === 1 ? "bacio" : "baci"} 💋`,
                    "",
                    "Con amore ❤️",
                  ];
                  const mailto = `mailto:malfsoloperte@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;
                  window.location.href = mailto;
                  setOrdered(true);
                }}
                className="mt-6 w-full bg-primary text-primary-foreground font-[family-name:'Cormorant_Garamond'] uppercase tracking-widest text-lg py-4 rounded-lg shadow-lg hover:opacity-90 active:scale-[0.99] transition"
              >
                Ordina ora
              </button>
              {ordered && (
                <div className="mt-5 text-center soft-fade-in">
                  <p className="text-lg text-foreground">
                    Ordine confermato 💋
                  </p>
                  <p className="text-base italic text-muted-foreground mt-1">
                    Il conto è di <span className="text-primary font-semibold">{totalKisses} {totalKisses === 1 ? "bacio" : "baci"}</span>. Lo chef ti aspetta. ❤️
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        <Separator />

        {/* Galleria Noi Due */}
        <section>
          <SectionTitle>Noi Due</SectionTitle>
          <p className="text-center text-base italic text-muted-foreground mb-8">
            Qualche ricordo, incorniciato nel cuore.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8">
            {GALLERY.map((photo, i) => (
              <div
                key={i}
                className="photo-frame-wrapper"
                style={{ transform: `rotate(${photo.rotate})` }}
              >
                <div className={`photo-frame ${photo.shape}`}>
                  <img src={photo.src} alt={`Noi due – ricordo ${i + 1}`} loading="lazy" />
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-8">
            <span className="text-primary text-2xl heartbeat inline-block" aria-hidden="true">💖</span>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-16 pt-10 border-t border-border text-center">
          <p className="text-base md:text-lg italic text-muted-foreground leading-relaxed max-w-xl mx-auto">
            Si informa la gentile cliente che il conto verrà saldato esclusivamente in baci e coccole. Non si accettano contanti né carte di credito.
          </p>
          <span className="mt-4 inline-block text-primary text-2xl" aria-hidden="true">💋</span>
        </footer>
      </main>

      {/* Barra totale fissa */}
      {hasSelection && (
        <div className="fixed bottom-0 inset-x-0 z-20 bg-card/95 backdrop-blur border-t border-border shadow-2xl">
          <div className="max-w-2xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-widest text-muted-foreground">
                {totalItems} {totalItems === 1 ? "piatto" : "piatti"}
              </span>
              <span className="text-xl font-bold text-primary">
                💋 {totalKisses} {totalKisses === 1 ? "bacio" : "baci"}
              </span>
            </div>
            <a
              href="#il-tuo-ordine"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById("riepilogo")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="bg-primary text-primary-foreground font-[family-name:'Cormorant_Garamond'] uppercase tracking-widest text-sm md:text-base px-5 py-3 rounded-lg shadow hover:opacity-90 active:scale-[0.99] transition"
            >
              Vedi ordine
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
