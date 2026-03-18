const router = require("express").Router();
const db = require("../config/db");

router.get("/", async (req, res, next) => {
  try {
    const { status } = req.query;
    let q = `SELECT k.*, json_agg(ki ORDER BY ki.id) AS items
             FROM kots k LEFT JOIN kot_items ki ON ki.kot_id = k.id WHERE 1=1`;
    const params = [];
    if (status) q += ` AND k.status = $${params.push(status)}`;
    else q += ` AND k.status NOT IN ('served','cancelled')`;
    q += ` AND DATE(k.created_at) = CURRENT_DATE GROUP BY k.id ORDER BY k.created_at`;
    const { rows } = await db.query(q, params);
    res.json(rows);
  } catch (err) { next(err); }
});

router.patch("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;
    const { rows } = await db.query(
      "UPDATE kots SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING *",
      [status, req.params.id]
    );
    req.app.get("io")?.to("kitchen").emit("kot:updated", { id: req.params.id, status });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

module.exports = router;
