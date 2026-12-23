import express from "express";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT) || 3001;
const root = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = path.join(root, "data");
const dataFile = path.join(dataDirectory, "products.json");

app.use(express.json({ limit: "32kb" }));

async function readProducts() {
  try {
    const contents = await readFile(dataFile, "utf8");
    const products = JSON.parse(contents);
    if (!Array.isArray(products)) {
      throw new Error("Product data must be an array.");
    }
    return products;
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function saveProducts(products) {
  await mkdir(dataDirectory, { recursive: true });
  await writeFile(dataFile, `${JSON.stringify(products, null, 2)}\n`, "utf8");
}

function validateProduct(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const category = typeof body?.category === "string" ? body.category.trim() : "";
  const quantity = Number(body?.quantity);
  const price = Number(body?.price);

  if (!name || !category) {
    return { error: "กรุณากรอกชื่อสินค้าและหมวดหมู่" };
  }
  if (!Number.isInteger(quantity) || quantity < 0) {
    return { error: "จำนวนสินค้าต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป" };
  }
  if (!Number.isFinite(price) || price < 0) {
    return { error: "ราคาต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป" };
  }

  return { product: { name, category, quantity, price } };
}

app.get("/api/products", async (_request, response, next) => {
  try {
    response.json(await readProducts());
  } catch (error) {
    next(error);
  }
});

app.post("/api/products", async (request, response, next) => {
  try {
    const result = validateProduct(request.body);
    if (result.error) return response.status(400).json({ error: result.error });

    const products = await readProducts();
    const product = { id: randomUUID(), ...result.product, createdAt: new Date().toISOString() };
    products.unshift(product);
    await saveProducts(products);
    response.status(201).json(product);
  } catch (error) {
    next(error);
  }
});

app.put("/api/products/:id", async (request, response, next) => {
  try {
    const result = validateProduct(request.body);
    if (result.error) return response.status(400).json({ error: result.error });

    const products = await readProducts();
    const index = products.findIndex((product) => product.id === request.params.id);
    if (index === -1) return response.status(404).json({ error: "ไม่พบสินค้าที่ต้องการแก้ไข" });

    products[index] = { ...products[index], ...result.product, updatedAt: new Date().toISOString() };
    await saveProducts(products);
    response.json(products[index]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/products/:id", async (request, response, next) => {
  try {
    const products = await readProducts();
    const remaining = products.filter((product) => product.id !== request.params.id);
    if (remaining.length === products.length) {
      return response.status(404).json({ error: "ไม่พบสินค้าที่ต้องการลบ" });
    }

    await saveProducts(remaining);
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" });
});

app.listen(port, "127.0.0.1", () => {
  console.log(`Inventory API ready at http://127.0.0.1:${port}`);
});
