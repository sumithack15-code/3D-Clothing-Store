import { useState, type FormEvent } from 'react';

export function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'subscribed'>('idle');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!ok) {
      setStatus('error');
      return;
    }
    setStatus('subscribed');
    setEmail('');
  };

  return (
    <footer
      id="journal"
      className="bg-canvas border-t border-hairline"
    >
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-hairline">
          <div className="md:col-span-4">
            <p className="font-display text-2xl font-medium tracking-[0.04em] text-ink mb-3">
              Maison Veren
            </p>
            <p className="text-sm text-ink-muted leading-relaxed max-w-xs">
              Independent outerwear and tailoring house founded in Milan. Private salon appointments available in Milan, Paris, and Tokyo.
            </p>
          </div>

          <div className="md:col-span-2 text-sm">
            <p className="text-xs text-ink-subtle mb-3">House</p>
            <ul className="flex flex-col gap-2 text-ink-muted">
              <li><a href="#atelier" className="hover:text-ink transition-colors">3D Atelier</a></li>
              <li><a href="#collection" className="hover:text-ink transition-colors">Collection</a></li>
              <li><a href="#tailoring" className="hover:text-ink transition-colors">Craftsmanship</a></li>
            </ul>
          </div>

          <div className="md:col-span-2 text-sm">
            <p className="text-xs text-ink-subtle mb-3">Salons</p>
            <ul className="flex flex-col gap-2 text-ink-muted">
              <li>Milan · Via Brera 28</li>
              <li>Paris · Rue de Saintonge</li>
              <li>Tokyo · Minami-Aoyama</li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs text-ink-subtle mb-3">Seasonal Dispatch</p>
            <p className="text-sm text-ink-muted mb-4">
              Receive private notes when numbered fabric editions release from the mill.
            </p>
            <form onSubmit={handleSubmit} noValidate className="flex gap-2">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address for seasonal dispatch
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status !== 'idle') setStatus('idle');
                }}
                placeholder="Your email address"
                className="flex-1 min-w-0 h-10 px-3 text-sm bg-canvas border border-hairline focus:border-ink focus:outline-none text-ink"
              />
              <button
                type="submit"
                className="h-10 px-5 bg-ink text-canvas text-xs font-medium hover:bg-[#2a2927] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Subscribe
              </button>
            </form>
            {status === 'error' && (
              <p role="alert" className="text-xs text-[#8C2D25] mt-2">
                Please enter a valid email address.
              </p>
            )}
            {status === 'subscribed' && (
              <p role="status" className="text-xs text-ink mt-2">
                Thank you. You are subscribed to seasonal dispatches.
              </p>
            )}
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ink-subtle">
          <p>© {new Date().getFullYear()} Maison Veren S.r.l. All rights reserved.</p>
          <p>Complimentary express courier on orders over $1,000</p>
        </div>
      </div>
    </footer>
  );
}
