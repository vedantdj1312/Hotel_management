const router = require("express").Router();
const db = require("../config/db");

// Sales summary (daily/weekly/monthly)
router.get("/sales", async (req, res, next) => {
  try {
    const { from, to, group_by = 'day' } = req.query;
    const start = from || new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
    const end = to || new Date().toISOString().slice(0, 10);

    const { rows } = await db.query(
      `SELECT
        DATE_TRUNC($1, created_at)::DATE AS period,
        COUNT(*) FILTER (WHERE status != 'cancelled') AS total_orders,
        COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled_orders,
        COALESCE(SUM(grand_total) FILTER (WHERE status = 'settled'), 0) AS revenue,
        COALESCE(AVG(grand_total) FILTER (WHERE status = 'settled'), 0) AS avg_order_value,
        COALESCE(SUM(cgst_amount + sgst_amount) FILTER (WHERE status = 'settled'), 0) AS total_tax
       FROM orders
       WHERE created_at >= $2 AND created_at <= $3::DATE + 1
       GROUP BY 1 ORDER BY 1`,
      [group_by, start, end]
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// Item-wise sales
router.get("/items", async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const start = from || new Date().toISOString().slice(0, 10);
    const end = to || start;
    const { rows } = await db.query(
      `SELECT oi.item_name, SUM(oi.quantity) AS qty_sold,
              SUM(oi.total_price) AS revenue,
              COUNT(DISTINCT oi.order_id) AS order_count
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE DATE(o.created_at) BETWEEN $1 AND $2 AND o.status = 'settled'
       GROUP BY oi.item_name ORDER BY qty_sold DESC LIMIT 30`,
      [start, end]
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// Payment method breakdown
router.get("/payments", async (req, res, next) => {
  try {
    const { date } = req.query;
    const d = date || new Date().toISOString().slice(0, 10);
    const { rows } = await db.query(
      `SELECT payment_method, COUNT(*) AS orders, SUM(grand_total) AS total
       FROM orders WHERE DATE(settled_at) = $1 AND status = 'settled'
       GROUP BY payment_method ORDER BY total DESC`,
      [d]
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// Tax report
router.get("/tax", async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const start = from || new Date().toISOString().slice(0, 10);
    const end = to || start;
    const { rows } = await db.query(
      `SELECT DATE(settled_at) AS date,
              SUM(subtotal) AS taxable_amount,
              SUM(cgst_amount) AS cgst,
              SUM(sgst_amount) AS sgst,
              SUM(cgst_amount + sgst_amount) AS total_tax,
              SUM(grand_total) AS gross_total
       FROM orders WHERE DATE(settled_at) BETWEEN $1 AND $2 AND status = 'settled'
       GROUP BY 1 ORDER BY 1`,
      [start, end]
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// Dashboard summary
router.get("/dashboard", async (req, res, next) => {
  try {
    const { rows: [today] } = await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE status != 'cancelled') AS total_orders,
         COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled_orders,
         COUNT(*) FILTER (WHERE order_type = 'dine_in') AS dine_in,
         COUNT(*) FILTER (WHERE order_type = 'takeaway') AS takeaway,
         COUNT(*) FILTER (WHERE order_type = 'delivery') AS delivery,
         COALESCE(SUM(grand_total) FILTER (WHERE status = 'settled'), 0) AS revenue,
         COALESCE(AVG(grand_total) FILTER (WHERE status = 'settled'), 0) AS avg_order_value
       FROM orders WHERE DATE(created_at) = CURRENT_DATE`
    );

    const { rows: hourly } = await db.query(
      `SELECT EXTRACT(HOUR FROM created_at)::INT AS hour,
              COALESCE(SUM(grand_total), 0) AS revenue, COUNT(*) AS orders
       FROM orders WHERE DATE(created_at) = CURRENT_DATE AND status = 'settled'
       GROUP BY 1 ORDER BY 1`
    );

    const { rows: topItems } = await db.query(
      `SELECT oi.item_name, SUM(oi.quantity) AS qty FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE DATE(o.created_at) = CURRENT_DATE GROUP BY 1 ORDER BY 2 DESC LIMIT 5`
    );

    const { rows: [tables] } = await db.query(
      `SELECT COUNT(*) FILTER (WHERE status='occupied') AS occupied,
              COUNT(*) FILTER (WHERE status='available') AS available,
              COUNT(*) AS total FROM tables`
    );

    res.json({ today, hourly, topItems, tables });
  } catch (err) { next(err); }
});

module.exports = router;
