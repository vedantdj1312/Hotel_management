const router = require("express").Router();
const db = require("../config/db");

// GET all categories
router.get("/categories", async (req, res, next) => {
  try {
    const { rows } = await db.query(
      "SELECT *, (SELECT COUNT(*) FROM menu_items WHERE category_id = mc.id AND is_available = TRUE) AS item_count FROM menu_categories mc WHERE is_active = TRUE ORDER BY sort_order"
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// GET all items (with optional category filter)
router.get("/items", async (req, res, next) => {
  try {
    const { category_id, search } = req.query;
    let q = `SELECT mi.*, mc.name AS category_name FROM menu_items mi
             JOIN menu_categories mc ON mi.category_id = mc.id WHERE 1=1`;
    const params = [];
    if (category_id) { q += ` AND mi.category_id = $${params.push(category_id)}`; }
    if (search) { q += ` AND mi.name ILIKE $${params.push('%' + search + '%')}`; }
    q += " ORDER BY mi.sort_order, mi.name";
    const { rows } = await db.query(q, params);
    res.json(rows);
  } catch (err) { next(err); }
});

// GET single item
router.get("/items/:id", async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT mi.*, mc.name AS category_name FROM menu_items mi
       JOIN menu_categories mc ON mi.category_id = mc.id WHERE mi.id = $1`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Item not found" });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// POST create item
router.post("/items", async (req, res, next) => {
  try {
    const { category_id, name, description, price, mrp, is_veg, image_url, prep_time_minutes, tags, hsn_code } = req.body;
    const { rows } = await db.query(
      `INSERT INTO menu_items (category_id,name,description,price,mrp,is_veg,image_url,prep_time_minutes,tags,hsn_code)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [category_id, name, description, price, mrp, is_veg ?? true, image_url, prep_time_minutes ?? 15, tags ?? [], hsn_code]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

// PUT update item
router.put("/items/:id", async (req, res, next) => {
  try {
    const { name, price, description, is_veg, is_available, category_id, image_url, prep_time_minutes } = req.body;
    const { rows } = await db.query(
      `UPDATE menu_items SET name=$1,price=$2,description=$3,is_veg=$4,is_available=$5,
       category_id=$6,image_url=$7,prep_time_minutes=$8 WHERE id=$9 RETURNING *`,
      [name, price, description, is_veg, is_available, category_id, image_url, prep_time_minutes, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Item not found" });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// PATCH toggle availability
router.patch("/items/:id/toggle", async (req, res, next) => {
  try {
    const { rows } = await db.query(
      "UPDATE menu_items SET is_available = NOT is_available WHERE id = $1 RETURNING id, is_available",
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// DELETE item
router.delete("/items/:id", async (req, res, next) => {
  try {
    await db.query("DELETE FROM menu_items WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
