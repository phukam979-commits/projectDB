import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownToLine,
  Boxes,
  Cpu,
  HardDrive,
  Keyboard,
  MemoryStick,
  Monitor,
  Mouse,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";

const categories = ["หน่วยประมวลผล", "การ์ดจอ", "หน่วยความจำ", "อุปกรณ์จัดเก็บข้อมูล", "จอภาพ", "อุปกรณ์เสริม", "อื่นๆ"];
const categoryIcons = {
  หน่วยประมวลผล: Cpu,
  การ์ดจอ: Monitor,
  หน่วยความจำ: MemoryStick,
  "อุปกรณ์จัดเก็บข้อมูล": HardDrive,
  จอภาพ: Monitor,
  อุปกรณ์เสริม: Mouse,
  อื่นๆ: Keyboard,
};
const emptyForm = { name: "", category: categories[0], quantity: "", price: "" };
const currency = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 });

async function requestProducts(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้");
  }
  return response.status === 204 ? null : response.json();
}

function App() {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ทั้งหมด");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadProducts() {
    setLoading(true);
    try {
      setProducts(await requestProducts("/api/products"));
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("th");
    return products.filter((product) => {
      const matchesQuery = `${product.name} ${product.category}`.toLocaleLowerCase("th").includes(normalizedQuery);
      return matchesQuery && (selectedCategory === "ทั้งหมด" || product.category === selectedCategory);
    });
  }, [products, query, selectedCategory]);

  const totalUnits = products.reduce((sum, product) => sum + product.quantity, 0);
  const totalValue = products.reduce((sum, product) => sum + product.quantity * product.price, 0);
  const lowStock = products.filter((product) => product.quantity <= 5).length;

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  }

  function openEditForm(product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category: product.category,
      quantity: String(product.quantity),
      price: String(product.price),
    });
    setError("");
    setModalOpen(true);
  }

  async function saveProduct(event) {
    event.preventDefault();
    setError("");
    try {
      await requestProducts(editingId ? `/api/products/${editingId}` : "/api/products", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, quantity: Number(form.quantity), price: Number(form.price) }),
      });
      setModalOpen(false);
      await loadProducts();
    } catch (saveError) {
      setError(saveError.message);
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`ต้องการลบ "${product.name}" ใช่หรือไม่?`)) return;
    try {
      await requestProducts(`/api/products/${product.id}`, { method: "DELETE" });
      await loadProducts();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="CompStock หน้าหลัก">
          <span className="brand-mark"><Boxes size={21} strokeWidth={2.2} /></span>
          <span>comp<span className="brand-light">stock</span><small>INVENTORY SYSTEM</small></span>
        </a>
        <div className="sidebar-label">เมนูหลัก</div>
        <button className="nav-item active"><Boxes size={18} /> ภาพรวมสินค้า</button>
        <div className="sidebar-label categories-label">หมวดหมู่สินค้า</div>
        <div className="category-nav">
          {categories.map((category) => {
            const Icon = categoryIcons[category];
            return (
              <button
                className={`nav-item ${selectedCategory === category ? "category-active" : ""}`}
                key={category}
                onClick={() => setSelectedCategory(selectedCategory === category ? "ทั้งหมด" : category)}
              >
                <Icon size={17} /> {category}
              </button>
            );
          })}
        </div>
        <div className="sidebar-bottom">
          <div className="secure-card">
            <span className="secure-icon"><ShieldCheck size={17} /></span>
            <div><strong>ข้อมูลปลอดภัย</strong><span>จัดเก็บในระบบของคุณ</span></div>
          </div>
          <div className="sidebar-footer"><span className="status-dot" /> ระบบพร้อมใช้งาน</div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">คลังสินค้า <span>/</span> <strong>ภาพรวม</strong></div>
          <div className="topbar-right">
            <span className="today-label">{new Intl.DateTimeFormat("th-TH", { dateStyle: "long" }).format(new Date())}</span>
            <span className="avatar">A</span>
          </div>
        </header>

        <section className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span /> INVENTORY OVERVIEW</div>
              <h1>คลังสินค้า</h1>
              <p>จัดการและติดตามสินค้าอุปกรณ์คอมพิวเตอร์ของคุณ</p>
            </div>
            <button className="primary-button" onClick={openCreateForm}><Plus size={18} /> เพิ่มสินค้าใหม่</button>
          </div>

          <div className="stats-grid">
            <article className="stat-card">
              <div className="stat-top"><span className="stat-icon blue"><Boxes size={19} /></span><span className="stat-caption">รายการทั้งหมด</span></div>
              <div className="stat-value">{products.length}<span> รายการ</span></div>
              <div className="stat-foot"><span className="tiny-indicator blue-indicator" /> สินค้าทั้งหมดในคลัง</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-icon violet"><Activity size={19} /></span><span className="stat-caption">จำนวนคงเหลือ</span></div>
              <div className="stat-value">{currency.format(totalUnits)}<span> ชิ้น</span></div>
              <div className="stat-foot"><span className="tiny-indicator violet-indicator" /> รวมทุกหมวดหมู่</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-icon green"><ArrowDownToLine size={19} /></span><span className="stat-caption">มูลค่าคงคลัง</span></div>
              <div className="stat-value">฿{currency.format(totalValue)}</div>
              <div className="stat-foot"><span className="tiny-indicator green-indicator" /> คำนวณจากจำนวน × ราคา</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-icon amber"><SlidersHorizontal size={19} /></span><span className="stat-caption">สินค้าใกล้หมด</span></div>
              <div className="stat-value">{lowStock}<span> รายการ</span></div>
              <div className="stat-foot"><span className="tiny-indicator amber-indicator" /> สินค้าคงเหลือไม่เกิน 5 ชิ้น</div>
            </article>
          </div>

          <section className="inventory-panel">
            <div className="panel-heading">
              <div>
                <h2>รายการสินค้า</h2>
                <p>สินค้าทั้งหมดในคลังของคุณ <span className="item-count">{filteredProducts.length}</span></p>
              </div>
              <div className="panel-controls">
                <label className="search-box">
                  <Search size={17} />
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ค้นหาสินค้า..." />
                  {query && <button className="clear-search" onClick={() => setQuery("")} aria-label="ล้างคำค้น"><X size={15} /></button>}
                </label>
                <select className="category-select" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} aria-label="กรองตามหมวดหมู่">
                  <option value="ทั้งหมด">ทุกหมวดหมู่</option>
                  {categories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </div>
            </div>

            {error && !modalOpen && <div className="error-banner" role="alert">{error}<button onClick={loadProducts}>ลองอีกครั้ง</button></div>}
            <div className="table-wrap">
              <table>
                <thead><tr><th>สินค้า</th><th>หมวดหมู่</th><th>จำนวนคงเหลือ</th><th>ราคาต่อชิ้น</th><th>มูลค่ารวม</th><th><span className="sr-only">การจัดการ</span></th></tr></thead>
                <tbody>
                  {loading ? (
                    <tr><td className="empty-state" colSpan="6"><span className="spinner" /> กำลังโหลดข้อมูล...</td></tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr><td className="empty-state" colSpan="6"><span className="empty-icon"><Boxes size={22} /></span><strong>{query || selectedCategory !== "ทั้งหมด" ? "ไม่พบสินค้าที่ค้นหา" : "ยังไม่มีสินค้าในคลัง"}</strong><span>{query || selectedCategory !== "ทั้งหมด" ? "ลองค้นหาด้วยคำอื่นหรือเปลี่ยนหมวดหมู่" : "เริ่มต้นจัดการคลังสินค้าด้วยการเพิ่มรายการแรกของคุณ"}</span>{!query && selectedCategory === "ทั้งหมด" && <button className="text-button" onClick={openCreateForm}><Plus size={15} /> เพิ่มสินค้า</button>}</td></tr>
                  ) : filteredProducts.map((product) => {
                    const Icon = categoryIcons[product.category] || Boxes;
                    return (
                      <tr key={product.id}>
                        <td><div className="product-cell"><span className="product-icon"><Icon size={18} /></span><strong>{product.name}</strong></div></td>
                        <td><span className="category-pill">{product.category}</span></td>
                        <td><span className={`stock-count ${product.quantity <= 5 ? "stock-low" : ""}`}><span />{product.quantity} ชิ้น</span></td>
                        <td>฿{currency.format(product.price)}</td>
                        <td className="total-cell">฿{currency.format(product.quantity * product.price)}</td>
                        <td><div className="row-actions"><button onClick={() => openEditForm(product)}>แก้ไข</button><button className="delete-action" onClick={() => deleteProduct(product)}>ลบ</button></div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="panel-footer"><span>แสดง <strong>{filteredProducts.length}</strong> จาก <strong>{products.length}</strong> รายการ</span><span><span className="status-dot" /> อัปเดตข้อมูลล่าสุด</span></div>
          </section>
          <footer className="page-footer">CompStock <span>·</span> ระบบจัดการสินค้าไอทีที่เรียบง่ายและมีประสิทธิภาพ</footer>
        </section>
      </main>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}>
          <section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading"><div><span className="modal-kicker">{editingId ? "UPDATE ITEM" : "NEW ITEM"}</span><h2 id="modal-title">{editingId ? "แก้ไขสินค้า" : "เพิ่มสินค้าใหม่"}</h2></div><button className="icon-button" onClick={() => setModalOpen(false)} aria-label="ปิด"><X size={19} /></button></div>
            <form onSubmit={saveProduct}>
              <label>ชื่อสินค้า<input autoFocus required maxLength="100" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="เช่น CPU Intel Core i5-14400F" /></label>
              <label>หมวดหมู่<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
              <div className="form-row">
                <label>จำนวนคงเหลือ (ชิ้น)<input required type="number" min="0" step="1" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} placeholder="0" /></label>
                <label>ราคาต่อชิ้น (บาท)<input required type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="0.00" /></label>
              </div>
              {error && <div className="form-error" role="alert">{error}</div>}
              <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>ยกเลิก</button><button type="submit" className="primary-button"><Plus size={16} /> {editingId ? "บันทึกการแก้ไข" : "เพิ่มสินค้า"}</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
