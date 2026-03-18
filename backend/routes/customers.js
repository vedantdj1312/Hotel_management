const router = require("express").Router();
const db = require("../config/db");

router.get("/", async (req, res, next) => {
  try {
    const { search } = req.query;
    let q = "SELECT * FROM customers WHERE 1=1";
    const params = [];
    if (search) q += ` AND (name ILIKE $${params.push('%'+search+'%')} OR phone ILIKE $${params.push('%'+search+'%')})`;
    q += " ORDER BY total_spent DESC LIMIT 100";
    const { rows } = await db.query(q, params);
    res.json(rows);
  } catch (err) { next(err); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { rows: [cust] } = await db.query("SELECT * FROM customers WHERE id=$1", [req.params.id]);
    if (!cust) return res.status(404).json({ error: "Not found" });
    const { rows: orders } = await db.query(
      "SELECT * FROM orders WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 10", [req.params.id]
    );
    res.json({ ...cust, recent_orders: orders });
  } catch (err) { next(err); }
});

router.post("/", async (req, res, next) => {
  try {
    const { name, phone, email, dob, anniversary, address } = req.body;
    const { rows } = await db.query(
      "INSERT INTO customers (name,phone,email,dob,anniversary,address) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *",
      [name, phone, email, dob, anniversary, address]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

router.put("/:id", async (req, res, next) => {
  try {
    const { name, phone, email, address } = req.body;
    const { rows } = await db.query(
      "UPDATE customers SET name=$1,phone=$2,email=$3,address=$4 WHERE id=$5 RETURNING *",
      [name, phone, email, address, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) { next(err); }
});

module.exports = router;
