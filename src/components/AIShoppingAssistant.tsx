import { useState } from 'react';
import { ArrowRight, LoaderCircle, Sparkles, ShieldCheck } from 'lucide-react';

interface AIProduct {
  id: string;
  title: string;
  brand: string | null;
  department: string;
  category: string;
  price: { amount: number; currency: string; sourceUrl: string; verifiedAt: string } | null;
  rating: { value: number; count: number; sourceUrl: string } | null;
  availability: string;
  productUrl: string;
}
interface AIResponse {
  status: 'ai_inference' | 'ai_not_configured' | 'no_verified_matches' | 'ai_unavailable';
  provider: string;
  explanation: string;
  products: AIProduct[];
  caveats: string[];
}
const formatPrice = (product: AIProduct) => product.price
  ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: product.price.currency }).format(product.price.amount)
  : 'Price not supplied';

export default function AIShoppingAssistant() {
  const [query, setQuery] = useState('');
  const [budget, setBudget] = useState('');
  const [brand, setBrand] = useState('');
  const [preferences, setPreferences] = useState('');
  const [result, setResult] = useState<AIResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!query.trim() || loading) return;
    setLoading(true); setError(''); setResult(null);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch('/api/ai-shopping', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          query: query.trim(),
          ...(budget.trim() ? { budgetMax: Number(budget), currency: 'INR' } : {}),
          ...(brand.trim() ? { brand: brand.trim() } : {}),
          preferences: preferences.split(',').map(value => value.trim()).filter(Boolean).slice(0, 8),
        }),
        signal: controller.signal,
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const message = payload && typeof payload === 'object' && 'error' in payload ? String(payload.error) : 'Shopping assistant request failed.';
        throw new Error(message);
      }
      if (!payload || typeof payload !== 'object' || !Array.isArray(payload.products) || typeof payload.explanation !== 'string') {
        throw new Error('The shopping service returned an invalid response.');
      }
      setResult(payload as AIResponse);
    } catch (cause) {
      setError(cause instanceof Error && cause.name === 'AbortError'
        ? 'The shopping service took too long. Please try again.'
        : cause instanceof Error ? cause.message : 'The shopping service is unavailable.');
    } finally {
      window.clearTimeout(timeout); setLoading(false);
    }
  };

  return <section className="section-pad ai-section ai-live-section" aria-labelledby="ai-shopping-title">
    <div className="ai-orb"><Sparkles size={29}/><span>V / IQ</span><small>SHOPPING INTELLIGENCE</small></div>
    <div className="ai-content">
      <div className="eyebrow">CATALOGUE-GROUNDED SHOPPING ASSISTANT</div>
      <h2 id="ai-shopping-title">Ask. Explore.<br/><em>Discover.</em></h2>
      <p>Describe what matters. VELMORA retrieves matching product records first, then uses a server-configured AI provider when available. Recommendations never create product facts.</p>
      <form className="ai-input ai-live-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="velmora-ai-query">Describe what you are looking for</label>
        <input id="velmora-ai-query" value={query} onChange={event => setQuery(event.target.value)} maxLength={600} required placeholder="Find headphones for travel with long battery life"/>
        <button type="submit" aria-label="Ask VELMORA" disabled={loading || !query.trim()}>{loading ? <LoaderCircle size={17} className="ai-spinner"/> : <ArrowRight size={17}/>}</button>
      </form>
      <div className="ai-live-options">
        <label>Maximum budget (INR)<input inputMode="decimal" type="number" min="0" max="100000000" value={budget} onChange={event => setBudget(event.target.value)} placeholder="Optional"/></label>
        <label>Preferred brand<input value={brand} maxLength={100} onChange={event => setBrand(event.target.value)} placeholder="Optional"/></label>
        <label>Preferences<input value={preferences} maxLength={500} onChange={event => setPreferences(event.target.value)} placeholder="e.g. black, lightweight, travel"/></label>
      </div>
      <div className="suggestions"><span>TRY</span>{['Headphones for travel','Minimal home lighting','A gift under ₹5000'].map(value => <button key={value} type="button" onClick={() => setQuery(value)}>{value}</button>)}</div>
      {loading && <p className="ai-status" role="status">Searching verified catalogue records and contacting the configured AI service…</p>}
      {error && <p className="ai-error" role="alert">{error}</p>}
      {result && <div className="ai-response" aria-live="polite">
        <span>{result.status === 'ai_inference' ? 'AI-GENERATED EXPLANATION · CATALOGUE-GROUNDED' : result.status.replace(/_/g, ' ').toUpperCase()}</span>
        <p>{result.explanation}</p>
        {result.products.length > 0 && <div className="ai-product-results">{result.products.map(product => <article key={product.id}>
          <b>{product.title}</b><small>{product.brand || 'Brand not supplied'} · {product.department} / {product.category}</small>
          <span>{formatPrice(product)} · {product.rating ? product.rating.value.toFixed(1) + '/5 (' + product.rating.count + ')' : 'Rating not supplied'} · {product.availability.replace(/_/g, ' ')}</span>
          <a href={product.productUrl} target="_blank" rel="noreferrer">Open source record</a>
        </article>)}</div>}
        {result.caveats.map((caveat, index) => <small className="ai-caveat" key={index}>{caveat}</small>)}
        {result.status === 'ai_inference' && <small className="ai-proof"><ShieldCheck size={12}/> AI explanation is separate from verified catalogue facts.</small>}
      </div>}
    </div>
  </section>;
}
