const router = require("express").Router();
const db = require("../config/db");
const { v4: uuidv4 } = require("uuid");

// GET orders (with filters)
router.get("/", async (req, res, next) => {
  try {
    const { status, date, order_type, limit = 50, offset = 0 } = req.query;
    let q = `SELECT o.*, t.table_number, c.name AS customer_name,
             u.name AS waiter_name,
             (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
             FROM orders o
             LEFT JOIN tables t ON o.table_id = t.id
             LEFT JOIN customers c ON o.customer_id = c.id
             LEFT JOIN users u ON o.waiter_id = u.id
             WHERE 1=1`;
    const params = [];
    if (status) q += ` AND o.status = $${params.push(status)}`;
    if (order_type) q += ` AND o.order_type = $${params.push(order_type)}`;
    if (date) q += ` AND DATE(o.created_at) = $${params.push(date)}`;
    else q += ` AND DATE(o.created_at) = CURRENT_DATE`;
    q += ` ORDER BY o.created_at DESC LIMIT $${params.push(limit)} OFFSET $${params.push(offset)}`;
    const { rows } = await db.query(q, params);
    res.json(rows);
  } catch (err) { next(err); }
});

// GET single order with items
router.get("/:id", async (req, res, next) => {
  try {
    const { rows: [order] } = await db.query(
      `SELECT o.*, t.table_number, c.name AS customer_name FROM orders o
       LEFT JOIN tables t ON o.table_id = t.id
       LEFT JOIN customers c ON o.customer_id = c.id
       WHERE o.id = $1`, [req.params.id]
    );
    if (!order) return res.status(404).json({ error: "Order not found" });
    const { rows: items } = await db.query(
      "SELECT * FROM order_items WHERE order_id = $1 ORDER BY created_at", [req.params.id]
    );
    res.json({ ...order, items });
  } catch (err) { next(err); }
});

// POST create order
router.post("/", async (req, res, next) => {
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const { table_id, customer_id, order_type, pax, items, notes } = req.body;

    // Calculate totals
    let subtotal = 0;
    const { rows: [settings] } = await client.query("SELECT * FROM outlet_settings LIMIT 1");
    const cgst_rate = parseFloat(settings?.cgst_rate || 2.5) / 100;
    const sgst_rate = parseFloat(settings?.sgst_rate || 2.5) / 100;

    for (const item of items) {
      subtotal += item.unit_price * item.quantity;
    }
    const cgst = subtotal * cgst_rate;
    const sgst = subtotal * sgst_rate;
    const grand_total = subtotal + cgst + sgst;

    const orderId = uuidv4();
    await client.query(
      `INSERT INTO orders (id,table_id,customer_id,order_type,pax,waiter_id,subtotal,cgst_amount,sgst_amount,grand_total,notes,status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'confirmed')`,
      [orderId, table_id, customer_id, order_type || 'dine_in', pax || 1, req.user.id, subtotal, cgst, sgst, grand_total, notes]
    );

    // Insert items
    for (const item of items) {
      await client.query(
        `INSERT INTO order_items (order_id,item_id,item_name,variant_name,quantity,unit_price,total_price,addons,notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [orderId, item.item_id, item.item_name, item.variant_name, item.quantity,
         item.unit_price, item.unit_price * item.quantity, JSON.stringify(item.addons || []), item.notes]
      );
    }

    // Update table status
    if (table_id) {
      await client.query("UPDATE tables SET status='occupied', current_order_id=$1, occupied_at=NOW() WHERE id=$2",
        [orderId, table_id]);
    }

    // Auto-create KOT
    const kotId = uuidv4();
    const { rows: [tableRow] } = await client.query("SELECT table_number FROM tables WHERE id=$1", [table_id || 0]);
    await client.query(
      `INSERT INTO kots (id,order_id,table_id,table_number,order_type,status) VALUES ($1,$2,$3,$4,$5,'pending')`,
      [kotId, orderId, table_id, tableRow?.table_number || 'Takeaway', order_type || 'dine_in']
    );
    for (const item of items) {
      await client.query(
        `INSERT INTO kot_items (kot_id,item_name,quantity,notes) VALUES ($1,$2,$3,$4)`,
        [kotId, item.item_name, item.quantity, item.notes]
      );
    }

    await client.query("COMMIT");

    // Emit real-time KOT
    req.app.get("io")?.to("kitchen").emit("kot:new", { kotId, orderId });

    const { rows: [newOrder] } = await db.query("SELECT * FROM orders WHERE id=$1", [orderId]);
    res.status(201).json(newOrder);
  } catch (err) {
    await client.query("ROLLBACK");
    next(err);
  } finally { client.release(); }
});

// PATCH update status
router.patch("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;
    const { rows } = await db.query(
      "UPDATE orders SET status=$1 WHERE id=$2 RETURNING *", [status, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Not found" });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// POST settle/payment
router.post("/:id/settle", async (req, res, next) => {
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const { payment_method, amount_paid, discount_amount, customer_id } = req.body;
    const { rows: [order] } = await client.query("SELECT * FROM orders WHERE id=$1", [req.params.id]);
    if (!order) return res.status(404).json({ error: "Order not found" });

    const discounted_total = order.grand_total - (discount_amount || 0);
    await client.query(
      `UPDATE orders SET status='settled', payment_method=$1, amount_paid=$2,
       discount_amount=$3, settled_at=NOW() WHERE id=$4`,
      [payment_method, amount_paid, discount_amount || 0, req.params.id]
    );
    if (order.table_id) {
      await client.query("UPDATE tables SET status='dirty', current_order_id=NULL WHERE id=$1", [order.table_id]);
    }
    if (customer_id) {
      const pts = Math.floor(discounted_total / 10);
      await client.query(
        "UPDATE customers SET loyalty_points=loyalty_points+$1, total_orders=total_orders+1, total_spent=total_spent+$2 WHERE id=$3",
        [pts, discounted_total, customer_id]
      );
    }
    await client.query("COMMIT");
    res.json({ success: true, change: amount_paid - discounted_total });
  } catch (err) {
    await client.query("ROLLBACK");
    next(err);
  } finally { client.release(); }
});

module.exports = router;
