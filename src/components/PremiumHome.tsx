import { ArrowRight, ArrowUpRight, Building2, Cpu, GitCompareArrows, Layers3 } from 'lucide-react';
import { products, type Product } from '../data';

type Props = {
  card: (product: Product) => React.ReactNode;
  browse: (category: string, query?: string) => void;
  go: (page: string) => void;
  onQuote: (notes: string) => void;
};

const departments = ['Graphics Cards', 'Processors', 'Motherboards', 'Memory', 'Storage', 'Power Supplies', 'Cooling', 'PC Cases'];
const systems = [
  { name: 'Apex 4K', audience: 'Gaming', detail: 'High-refresh 4K gaming, streaming and enthusiast upgrades.', parts: 'Ryzen 7 9850X3D / GeForce RTX 5090' },
  { name: 'Creator Ultra', audience: 'Content creation', detail: 'Colour grading, editing and GPU-accelerated production.', parts: 'Ryzen 9 9950X3D2 / 96 GB DDR5' },
  { name: 'Titan Workstation', audience: 'Professional workloads', detail: 'Large datasets, simulation and demanding 3D projects.', parts: 'Threadripper PRO 9995WX / RTX PRO 6000' },
];

export default function PremiumHome({ card, browse, go, onQuote }: Props) {
  const featured = departments.slice(0, 4).flatMap(category => products.find(product => product.category === category && product.price > 0) ?? []);
  return <main className="premium-home">
    <section className="store-hero" aria-labelledby="store-hero-title">
      <div className="store-hero-copy">
        <div className="eyebrow">COREBYTE360 / PC HARDWARE</div>
        <h1 id="store-hero-title">Build for the way<br/>you work and play.</h1>
        <p>Explore PC components, compare the specs that matter, and configure a system around your games or workload.</p>
        <div className="store-hero-actions">
          <button className="btn primary" onClick={() => browse('All products')}>Shop components <ArrowRight size={17}/></button>
          <button className="btn outline" onClick={() => go('builder')}>Build a PC <ArrowUpRight size={16}/></button>
        </div>
      </div>
      <figure className="store-hero-art">
        <img src="/images/apex-concept.png" alt="Illustration of a custom Corebyte360 desktop PC" fetchPriority="high"/>
        <figcaption>APEX / CONCEPT SYSTEM</figcaption>
      </figure>
    </section>
    <div className="store-services">
      <span><Layers3 size={19}/> {products.length.toLocaleString('en-IN')} catalogue listings</span>
      <span><GitCompareArrows size={19}/> Compare model specifications</span>
      <span><Cpu size={19}/> Configure a custom PC</span>
    </div>
    <section className="section">
      <div className="section-heading split"><h2>Shop by category</h2><button className="text-link" onClick={() => browse('All products')}>View all products <ArrowRight size={16}/></button></div>
      <div className="real-category-grid">{departments.map(category => {
        const product = products.find(item => item.category === category);
        return <button key={category} onClick={() => browse(category)}>
          {product?.image && <img className="catalogue-photo" src={product.image} loading="lazy" alt=""/>}
          <b>{category}</b><span>{products.filter(item => item.category === category).length} products <ArrowUpRight size={14}/></span>
        </button>;
      })}</div>
    </section>
    <section className="section compact-section"><div className="section-heading"><h2>Featured components</h2></div><div className="product-grid">{featured.map(card)}</div></section>
    <section className="section compact-section" aria-labelledby="system-heading">
      <div className="section-heading"><div className="eyebrow">SYSTEMS BY COREBYTE360</div><h2 id="system-heading">Three builds. Three workloads.</h2></div>
      <div className="store-systems">{systems.map((system, index) => <article key={system.name}>
        <div className="store-system-index">0{index + 1} / {system.audience}</div>
        <h3>{system.name}</h3><p>{system.detail}</p><p className="store-system-parts">{system.parts}</p>
        <button className="text-link" onClick={() => onQuote(system.name + '\n' + system.parts)}>Request a quote <ArrowUpRight size={16}/></button>
      </article>)}</div>
    </section>
    <section className="business-banner">
      <div><div className="eyebrow">BUSINESS IT</div><h2>Equip your team</h2><p>Request an itemised quote for workstations, office hardware, and bulk component orders.</p><button className="btn primary" onClick={() => go('business')}>Start a procurement request <ArrowRight size={17}/></button></div><Building2 size={80} aria-hidden="true"/>
    </section>
  </main>;
}
