import React, { useEffect, useMemo, useState } from "react";
import { Search, ShoppingBag, Heart, Sun, Moon, X, Plus, Minus, ArrowUpRight, SlidersHorizontal, Check } from "lucide-react";
import { products } from "./data/products.js";
import { storeConfig } from "./data/storeConfig.js";
import { messages } from "./i18n.js";

const readStore = (key, fallback) => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  catch { return fallback; }
};
const writeStore = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
};
const formatPrice = (n, lang) => `${Number(n).toLocaleString(lang === "ar" ? "ar-YE" : "en-US")} ${lang === "ar" ? "ر.ي" : "YER"}`;
const photoFallback = "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=80";

function App() {
  const [lang, setLang] = useState(() => readStore("casa-lang", "ar"));
  const [theme, setTheme] = useState(() => readStore("casa-theme", "light"));
  const [cart, setCart] = useState(() => readStore("casa-cart", {}));
  const [favorites, setFavorites] = useState(() => readStore("casa-favorites", []));
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [drawer, setDrawer] = useState(null);
  const [selected, setSelected] = useState(null);
  const [checkout, setCheckout] = useState(false);
  const [whatsAppLink, setWhatsAppLink] = useState("");
  const [pendingOrder, setPendingOrder] = useState(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [newsletterMessage, setNewsletterMessage] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const t = messages[lang];
  const isAr = lang === "ar";
  const count = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const entries = Object.entries(cart).filter(([, qty]) => qty > 0);
  const subtotal = entries.reduce((sum, [id, qty]) => {
    const p = products.find(item => item.id === Number(id));
    return sum + (p ? p.price * qty : 0);
  }, 0);
  const hasDeliveryFee = Number.isFinite(storeConfig.deliveryFee) && storeConfig.deliveryFee >= 0;
  const hasFreeDeliveryThreshold = Number.isFinite(storeConfig.freeDeliveryFrom) && storeConfig.freeDeliveryFrom > 0;
  const deliveryIsFree = subtotal > 0 && hasDeliveryFee && hasFreeDeliveryThreshold && subtotal >= storeConfig.freeDeliveryFrom;
  const deliveryFee = subtotal === 0 ? 0 : !hasDeliveryFee ? null : deliveryIsFree ? 0 : storeConfig.deliveryFee;
  const total = subtotal + (deliveryFee ?? 0);
  const totalDisplay = deliveryFee === null
    ? `${formatPrice(subtotal, lang)} · ${t.deliveryNotIncluded}`
    : formatPrice(total, lang);
  const deliveryDisplay = deliveryFee === null
    ? t.deliveryToBeConfirmed
    : deliveryFee === 0 ? t.freeDelivery : formatPrice(deliveryFee, lang);

  useEffect(() => { writeStore("casa-lang", lang); document.documentElement.lang = lang; document.documentElement.dir = isAr ? "rtl" : "ltr"; }, [lang, isAr]);
  useEffect(() => { writeStore("casa-theme", theme); document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => writeStore("casa-cart", cart), [cart]);
  useEffect(() => writeStore("casa-favorites", favorites), [favorites]);

  const filteredProducts = useMemo(() => {
    let list = products.filter(p => {
      const searchable = `${p.name} ${p.nameAr} ${p.category} ${p.description} ${p.descriptionAr}`.toLowerCase();
      const matchesQuery = searchable.includes(query.trim().toLowerCase());
      return matchesQuery && (category === "All" || p.category === category);
    });
    if (sort === "low") list.sort((a,b) => a.price-b.price);
    if (sort === "high") list.sort((a,b) => b.price-a.price);
    if (sort === "az") list.sort((a,b) => (isAr ? a.nameAr.localeCompare(b.nameAr, "ar") : a.name.localeCompare(b.name)));
    return list;
  }, [query, category, sort, isAr]);

  const productName = p => isAr ? p.nameAr : p.name;
  const productDescription = p => isAr ? p.descriptionAr : p.description;
  const categoryName = c => t.categories[c] || c;

  function addToCart(id) {
    setCart(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    setDrawer("cart");
  }
  function changeQty(id, delta) {
    setCart(prev => {
      const next = { ...prev, [id]: Math.max(0, (prev[id] || 0) + delta) };
      if (!next[id]) delete next[id];
      return next;
    });
  }
  function toggleFavorite(id) {
    setFavorites(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }
  function goToShop() {
    document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
  }
  function openCheckout() {
    setDrawer(null);
    setCheckout(true);
    setWhatsAppLink("");
    setPendingOrder(null);
    setCheckoutError("");
  }
  function submitOrder(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const customer = {
      name: String(fd.get("name") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      governorate: String(fd.get("governorate") || "").trim(),
      address: String(fd.get("address") || "").trim(),
      notes: String(fd.get("notes") || "").trim(),
    };
    if (!customer.name || !customer.phone || !customer.governorate || !customer.address || !entries.length) return;

    const whatsappNumber = String(storeConfig.whatsapp || "").replace(/\D/g, "");
    if (!/^\d{8,15}$/.test(whatsappNumber)) {
      setCheckoutError(t.whatsappMissing);
      return;
    }

    const orderId = `CF-${Date.now().toString().slice(-8)}`;
    const itemLines = entries.map(([id, qty]) => {
      const p = products.find(x => x.id === Number(id));
      if (!p) return null;
      return `• ${productName(p)} × ${qty} — ${formatPrice(p.price * qty, lang)}`;
    }).filter(Boolean);

    const message = [
      isAr ? "طلب جديد من CASA FORM" : "New order from CASA FORM",
      `${isAr ? "رقم الطلب" : "Order reference"}: ${orderId}`,
      "",
      isAr ? "المنتجات:" : "Items:",
      ...itemLines,
      "",
      `${isAr ? "المجموع الفرعي" : "Subtotal"}: ${formatPrice(subtotal, lang)}`,
      `${isAr ? "التوصيل" : "Delivery"}: ${deliveryFee === null ? t.deliveryToBeConfirmed : deliveryFee === 0 ? t.freeDelivery : formatPrice(deliveryFee, lang)}`,
      `${isAr ? "الإجمالي" : "Total"}: ${deliveryFee === null ? `${t.deliveryNotIncluded}: ${formatPrice(subtotal, lang)}` : formatPrice(total, lang)}`,
      "",
      isAr ? "بيانات العميل:" : "Customer details:",
      `${isAr ? "الاسم" : "Name"}: ${customer.name}`,
      `${isAr ? "الهاتف" : "Phone"}: ${customer.phone}`,
      `${isAr ? "المحافظة / المدينة" : "Governorate / city"}: ${customer.governorate}`,
      `${isAr ? "العنوان" : "Address"}: ${customer.address}`,
      `${isAr ? "ملاحظات" : "Notes"}: ${customer.notes || (isAr ? "لا يوجد" : "None")}`,
      "",
      `${isAr ? "طريقة الدفع" : "Payment method"}: ${isAr ? "الدفع عند الاستلام" : "Cash on delivery"}`,
      isAr ? "أؤكد الطلب بعد مراجعة التفاصيل." : "Please confirm the order after reviewing the details.",
    ].join("\n");

    setCheckoutError("");
    setPendingOrder({ id: orderId, total, deliveryFee });
    setWhatsAppLink(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`);
  }

  function finishWhatsAppOrder() {
    setCart({});
    setCheckout(false);
    setWhatsAppLink("");
    setPendingOrder(null);
    setCheckoutError("");
  }
  const categories = [
    { id: "Furniture", label: t.catFurniture, image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80", number: "01" },
    { id: "Lighting", label: t.catLighting, image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80", number: "02" },
    { id: "Decor", label: t.catDecor, image: "https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=800&q=80", number: "03" },
    { id: "Textiles", label: t.catTextiles, image: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=80", number: "04" }
  ];

  return (
    <div className="site-shell">
      <div className="announcement">{t.announcement}<span className="announcement-dot">✳</span></div>
      <header className="site-header">
        <button className="mobile-search icon-button" aria-label={t.search} onClick={() => { goToShop(); setTimeout(() => document.getElementById("product-search")?.focus(), 300); }}><Search size={18}/></button>
        <nav className="main-nav">
          <a href="#shop">{t.navShop}</a><a href="#categories">{t.navCollections}</a><a href="#story">{t.navStory}</a>
        </nav>
        <a className="brand" href="#" aria-label="CASA FORM home"><span>CASA FORM</span><small>{storeConfig.tagline}</small></a>
        <div className="header-tools">
          <button className="text-tool language-toggle" onClick={() => setLang(isAr ? "en" : "ar")}>{isAr ? "EN" : "عربي"}</button>
          <button className="icon-button" onClick={() => setTheme(theme === "light" ? "dark" : "light")} aria-label={theme === "light" ? t.dark : t.light}>{theme === "light" ? <Moon size={18}/> : <Sun size={18}/>}</button>
          <button className="header-count" onClick={() => setDrawer("favorites")} aria-label={t.favorites}><Heart size={17}/><span>{favorites.length}</span></button>
          <button className="header-count bag-trigger" onClick={() => setDrawer("cart")} aria-label={t.bag}><ShoppingBag size={17}/><span>{count}</span></button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line"></span>{t.eyebrow}</div>
            <h1>{t.heroTitleA}<br/><em>{t.heroTitleB}</em></h1>
            <p>{t.heroText}</p>
            <button className="button-dark" onClick={goToShop}>{t.explore}<ArrowUpRight size={15}/></button>
            <div className="hero-index"><span>01 / 04</span><span className="hero-index-line"></span><span>CASA JOURNAL</span></div>
          </div>
          <div className="hero-visual">
            <img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1500&q=88" alt={isAr ? "غرفة معيشة بألوان طبيعية دافئة" : "Warm contemporary living room"} onError={e => {e.currentTarget.src=photoFallback;}}/>
            <div className="hero-image-label"><span>CASA FORM / 001</span><strong>{t.caption}</strong></div>
            <div className="hero-side-label">FORM FOLLOWS FEELING</div>
          </div>
          <div className="hero-number">C<span>F.</span></div>
        </section>

        <div className="trust-strip"><span>{t.trust1}</span><i></i><span>{t.trust2}</span><i></i><span>{t.trust3}</span></div>

        <section className="section categories-section" id="categories">
          <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line"></span>{t.categoryEyebrow}</div><h2>{t.categoryTitle}</h2></div><p>{t.categorySub}</p></div>
          <div className="category-grid">
            {categories.map(c => <button className={`category-tile ${category === c.id ? "selected" : ""}`} key={c.id} onClick={() => {setCategory(c.id); goToShop();}}>
              <img src={c.image} alt={c.label} loading="lazy" onError={e => {e.currentTarget.src=photoFallback;}}/>
              <span className="category-number">{c.number}</span><span className="category-label">{c.label}<ArrowUpRight size={17}/></span>
            </button>)}
          </div>
        </section>

        <section className="section catalog-section" id="shop">
          <div className="section-heading catalog-heading"><div><div className="eyebrow"><span className="eyebrow-line"></span>{t.catalogEyebrow}</div><h2>{t.catalogTitle}</h2></div><div className="catalog-count">{String(filteredProducts.length).padStart(2,"0")} <span>/ {String(products.length).padStart(2,"0")}</span></div></div>
          <div className="catalog-toolbar">
            <label className="search-field"><Search size={17}/><input id="product-search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t.search}/>{query && <button onClick={() => setQuery("")} aria-label={t.close}><X size={15}/></button>}</label>
            <button className={`filter-toggle ${filtersOpen ? "active" : ""}`} onClick={() => setFiltersOpen(v => !v)}><SlidersHorizontal size={16}/>{isAr ? "الفلاتر والترتيب" : "FILTER & SORT"}</button>
            <span className="result-caption">{filteredProducts.length} {t.pieces}</span>
          </div>
          {filtersOpen && <div className="filter-panel">
            <div className="filter-categories"><button className={category==="All"?"active":""} onClick={() => setCategory("All")}>{t.allCategories}</button>{categories.map(c => <button key={c.id} className={category===c.id?"active":""} onClick={() => setCategory(c.id)}>{c.label}</button>)}</div>
            <select value={sort} onChange={e => setSort(e.target.value)} aria-label={isAr ? "ترتيب المنتجات" : "Sort products"}>
              <option value="featured">{t.featured}</option><option value="low">{t.low}</option><option value="high">{t.high}</option><option value="az">{t.az}</option>
            </select>
          </div>}
          <div className="product-grid">
            {filteredProducts.map((p, index) => <article className="product-card" key={p.id}>
              <div className="product-image-wrap">
                <button className="product-image-button" onClick={() => setSelected(p)} aria-label={`${t.view}: ${productName(p)}`}><img src={p.image} alt={productName(p)} loading="lazy" onError={e => {e.currentTarget.src=photoFallback;}}/><span className="quick-view">{t.view}<ArrowUpRight size={14}/></span></button>
                {p.tag && <span className="product-tag">{t.tags[p.tag] || p.tag}</span>}
                <button className={`favorite-button ${favorites.includes(p.id) ? "is-favorite" : ""}`} onClick={() => toggleFavorite(p.id)} aria-label={t.favorites}><Heart size={17} fill={favorites.includes(p.id) ? "currentColor" : "none"}/></button>
                <span className="product-index">{String(index + 1).padStart(2,"0")}</span>
              </div>
              <div className="product-meta"><span>{categoryName(p.category)}</span><span>{p.id.toString().padStart(2,"0")}</span></div>
              <button className="product-title" onClick={() => setSelected(p)}>{productName(p)}</button>
              <div className="product-buy-row"><strong>{formatPrice(p.price, lang)}</strong><button className="add-button" onClick={() => addToCart(p.id)}><Plus size={15}/><span>{t.add}</span></button></div>
            </article>)}
          </div>
          {!filteredProducts.length && <div className="no-results"><Search size={26}/><p>{t.noProducts}</p><button className="button-outline" onClick={() => {setQuery("");setCategory("All");}}>{t.tryAgain}</button></div>}
          <div className="catalog-bottom"><span>CASA FORM — CURATED OBJECTS</span><span>{isAr ? "مختارة لتبقى" : "CHOSEN TO BELONG"}</span></div>
        </section>

        <section className="story-section" id="story">
          <div className="story-image"><img src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85" alt={isAr ? "خامات طبيعية في مساحة هادئة" : "Natural textures in a calm interior"} loading="lazy" onError={e => {e.currentTarget.src=photoFallback;}}/><span>THE CASA JOURNAL / 02</span></div>
          <div className="story-copy"><div className="eyebrow"><span className="eyebrow-line"></span>{t.storyEyebrow}</div><h2>{t.storyTitleA}<br/><em>{t.storyTitleB}</em></h2><p>{t.story1}</p><p>{t.story2}</p><button className="button-dark" onClick={goToShop}>{t.discover}<ArrowUpRight size={15}/></button><div className="story-signature">C<span>F.</span></div></div>
        </section>

        <section className="newsletter-section">
          <div className="newsletter-mark">✳</div><div className="eyebrow">{t.newsletterEyebrow}</div><h2>{t.newsletterTitle}</h2><p>{t.newsletterText}</p>
          <form className="newsletter-form" onSubmit={e => {e.preventDefault();setNewsletterMessage(t.newsletterDemo);e.currentTarget.reset();}}><input type="email" placeholder={t.email} required aria-label={t.email}/><button type="submit">{t.signUp}<ArrowUpRight size={16}/></button></form>{newsletterMessage && <p className="form-message" role="status">{newsletterMessage}</p>}
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-top"><a className="brand footer-brand" href="#"><span>CASA FORM</span><small>{storeConfig.tagline}</small></a><p>{t.footerText}</p><div className="footer-links"><a href="#shop">{t.navShop}</a><a href="#categories">{t.navCollections}</a><a href="#story">{t.navStory}</a></div></div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} CASA FORM</span><span className="demo-pill">{t.storeLabel}</span><span>{t.footerNote}</span></div>
      </footer>

      {drawer && <div className="scrim" onMouseDown={e => {if(e.target === e.currentTarget)setDrawer(null);}}>
        <aside className="side-drawer" aria-label={drawer === "cart" ? t.bagTitle : t.savedTitle}>
          <div className="drawer-header"><div><span className="eyebrow">{drawer === "cart" ? "YOUR SELECTION" : "YOUR EDIT"}</span><h2>{drawer === "cart" ? t.bagTitle : t.savedTitle}</h2></div><button className="icon-button" onClick={() => setDrawer(null)} aria-label={t.close}><X/></button></div>
          {drawer === "cart" ? <>
            {entries.length ? <div className="drawer-products">{entries.map(([id, qty]) => {const p=products.find(x=>x.id===Number(id));if(!p)return null;return <div className="drawer-product" key={id}><img src={p.image} alt={productName(p)}/><div className="drawer-product-info"><span className="product-type">{categoryName(p.category)}</span><strong>{productName(p)}</strong><span>{formatPrice(p.price,lang)}</span><div className="qty-control"><button onClick={() => changeQty(id,-1)} aria-label={t.remove}><Minus size={13}/></button><span>{qty}</span><button onClick={() => changeQty(id,1)} aria-label={t.add}><Plus size={13}/></button><button className="remove-button" onClick={() => setCart(prev => {const n={...prev};delete n[id];return n;})}>{t.remove}</button></div></div></div>;})}</div> : <div className="drawer-empty"><ShoppingBag size={30}/><p>{t.emptyBag}</p><button className="button-dark" onClick={() => {setDrawer(null);goToShop();}}>{t.continueShopping}<ArrowUpRight size={15}/></button></div>}
            {entries.length > 0 && <div className="drawer-checkout"><div className="summary-line"><span>{t.subtotal}</span><strong>{formatPrice(subtotal,lang)}</strong></div><div className="summary-line"><span>{t.delivery}</span><strong>{deliveryDisplay}</strong></div><div className="summary-line summary-total"><span>{deliveryFee === null ? t.subtotal : t.total}</span><strong>{totalDisplay}</strong></div><p className="demo-warning">{t.whatsappShortNote}</p><button className="button-dark full-width" onClick={openCheckout}>{t.checkout}<ArrowUpRight size={15}/></button></div>}
          </> : <>
            {favorites.length ? <div className="drawer-products">{products.filter(p => favorites.includes(p.id)).map(p => <div className="drawer-product" key={p.id}><img src={p.image} alt={productName(p)}/><div className="drawer-product-info"><span className="product-type">{categoryName(p.category)}</span><strong>{productName(p)}</strong><span>{formatPrice(p.price,lang)}</span><div className="saved-actions"><button className="text-action" onClick={() => {setDrawer(null);setSelected(p);}}>{t.view}</button><button className="text-action" onClick={() => addToCart(p.id)}>{t.add} +</button><button className="text-action" onClick={() => toggleFavorite(p.id)}>{t.remove}</button></div></div></div>)}</div> : <div className="drawer-empty"><Heart size={30}/><p>{t.emptySaved}</p><button className="button-dark" onClick={() => {setDrawer(null);goToShop();}}>{t.continueShopping}<ArrowUpRight size={15}/></button></div>}
          </>}
        </aside>
      </div>}

      {selected && <div className="modal-scrim" onMouseDown={e => {if(e.target===e.currentTarget)setSelected(null);}}><section className="product-modal" role="dialog" aria-modal="true" aria-label={productName(selected)}><button className="modal-close icon-button" onClick={() => setSelected(null)} aria-label={t.close}><X/></button><div className="modal-image"><img src={selected.image} alt={productName(selected)} onError={e => {e.currentTarget.src=photoFallback;}}/></div><div className="modal-details"><span className="eyebrow">{categoryName(selected.category)}</span><h2>{productName(selected)}</h2><strong className="modal-price">{formatPrice(selected.price,lang)}</strong><p>{productDescription(selected)}</p><p className="demo-warning">{t.whatsappShortNote}</p><button className="button-dark full-width" onClick={() => {const id=selected.id;setSelected(null);addToCart(id);}}><Plus size={16}/>{t.add}</button><button className="button-outline full-width" onClick={() => toggleFavorite(selected.id)}><Heart size={16} fill={favorites.includes(selected.id)?"currentColor":"none"}/>{favorites.includes(selected.id) ? t.remove : t.favorites}</button></div></section></div>}

      {checkout && <div className="modal-scrim checkout-scrim" onMouseDown={e => {if(e.target===e.currentTarget){setCheckout(false);setWhatsAppLink("");setPendingOrder(null);setCheckoutError("");}}}><section className="checkout-modal" role="dialog" aria-modal="true" aria-label={t.checkoutTitle}>
        <div className="checkout-heading"><div><span className="eyebrow">CASA FORM</span><h2>{whatsAppLink ? t.whatsappReadyTitle : t.checkoutTitle}</h2></div><button className="icon-button" onClick={() => {setCheckout(false);setWhatsAppLink("");setPendingOrder(null);setCheckoutError("");}} aria-label={t.close}><X/></button></div>
        {whatsAppLink ? <div className="success-state"><div className="success-icon"><Check size={28}/></div><p>{t.whatsappReadyText}</p><p>{t.orderNumber}: <strong>{pendingOrder?.id}</strong></p><div className="success-total"><span>{pendingOrder?.deliveryFee === null ? t.subtotal : t.total}</span><strong>{pendingOrder?.deliveryFee === null ? `${formatPrice(pendingOrder?.total ?? subtotal,lang)} · ${t.deliveryNotIncluded}` : formatPrice(pendingOrder?.total ?? total,lang)}</strong></div><a className="button-dark full-width whatsapp-open" href={whatsAppLink} target="_blank" rel="noopener noreferrer">{t.openWhatsApp}<ArrowUpRight size={15}/></a><p className="checkout-note">{t.whatsappSendReminder}</p><button className="button-outline full-width" type="button" onClick={finishWhatsAppOrder}>{t.finishOrder}</button></div> : <form className="checkout-form" onSubmit={submitOrder}>
          <p className="checkout-note">{t.checkoutNote}</p><div className="form-grid"><label>{t.fullName}<input name="name" autoComplete="name" required/></label><label>{t.phone}<input name="phone" type="tel" autoComplete="tel" placeholder="+967…" required/></label><label>{t.governorate}<input name="governorate" autoComplete="address-level1" required/></label><label>{t.address}<input name="address" autoComplete="street-address" required/></label><label className="wide-field">{t.notes}<textarea name="notes" rows="2"/></label></div>
          <fieldset className="payment-fieldset"><legend>{t.paymentMethod}</legend><div className="payment-option">{t.cod}</div></fieldset>
          {checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
          <div className="checkout-total"><span>{deliveryFee === null ? t.subtotal : t.total}</span><strong>{totalDisplay}</strong></div><button className="button-dark full-width" type="submit" disabled={!entries.length}>{t.placeOrder}<ArrowUpRight size={15}/></button>
        </form>}
      </section></div>}
    </div>
  );
}

export default App;
