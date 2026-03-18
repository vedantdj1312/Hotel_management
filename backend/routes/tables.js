// tables.js
const router = require("express").Router();
const db = require("../config/db");

router.get("/", async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT t.*, fs.name AS section_name FROM tables t
       LEFT JOIN floor_sections fs ON t.section_id = fs.id ORDER BY fs.sort_order, t.table_number`
    );
    res.json(rows);
  } catch (err) { next(err); }
});

router.patch("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;
    const { rows } = await db.query(
      "UPDATE tables SET status=$1 WHERE id=$2 RETURNING *", [status, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.post("/", async (req, res, next) => {
  try {
    const { section_id, table_number, capacity } = req.body;
    const { rows } = await db.query(
      "INSERT INTO tables (section_id,table_number,capacity) VALUES ($1,$2,$3) RETURNING *",
      [section_id, table_number, capacity]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

module.exports = router;
