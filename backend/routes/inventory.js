const router = require("express").Router();
const db = require("../config/db");

router.get("/", async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT ii.*, ic.name AS category_name FROM inventory_items ii
       LEFT JOIN inventory_categories ic ON ii.category_id = ic.id ORDER BY ic.name, ii.name`
    );
    res.json(rows);
  } catch (err) { next(err); }
});

router.post("/", async (req, res, next) => {
  try {
    const { category_id, name, unit, current_stock, min_stock, max_stock, cost_per_unit, supplier_name } = req.body;
    const { rows } = await db.query(
      `INSERT INTO inventory_items (category_id,name,unit,current_stock,min_stock,max_stock,cost_per_unit,supplier_name)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [category_id, name, unit, current_stock, min_stock, max_stock, cost_per_unit, supplier_name]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

router.post("/:id/transaction", async (req, res, next) => {
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const { type, quantity, unit_cost, notes } = req.body;
    const { rows: [item] } = await client.query("SELECT * FROM inventory_items WHERE id=$1", [req.params.id]);
    if (!item) return res.status(404).json({ error: "Item not found" });

    const newStock = type === 'purchase'
      ? item.current_stock + quantity
      : item.current_stock - quantity;

    await client.query("UPDATE inventory_items SET current_stock=$1, updated_at=NOW() WHERE id=$2",
      [newStock, req.params.id]);
    await client.query(
      `INSERT INTO stock_transactions (item_id,type,quantity,unit_cost,total_cost,notes,created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [req.params.id, type, quantity, unit_cost, (unit_cost || 0) * quantity, notes, req.user.id]
    );
    await client.query("COMMIT");
    res.json({ success: true, new_stock: newStock });
  } catch (err) {
    await client.query("ROLLBACK");
    next(err);
  } finally { client.release(); }
});

module.exports = router;
