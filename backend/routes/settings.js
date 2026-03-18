const router = require("express").Router();
const db = require("../config/db");
const { requireRole } = require("../middleware/auth");

router.get("/", async (req, res, next) => {
  try {
    const { rows } = await db.query("SELECT * FROM outlet_settings LIMIT 1");
    res.json(rows[0] || {});
  } catch (err) { next(err); }
});

router.put("/", requireRole("admin", "manager"), async (req, res, next) => {
  try {
    const {
      name, address, phone, email, gstin, fssai,
      cgst_rate, sgst_rate, service_charge,
      receipt_footer, printer_type, currency, timezone
    } = req.body;
    const { rows } = await db.query(
      `UPDATE outlet_settings SET
        name=$1, address=$2, phone=$3, email=$4, gstin=$5, fssai=$6,
        cgst_rate=$7, sgst_rate=$8, service_charge=$9,
        receipt_footer=$10, printer_type=$11, currency=$12, timezone=$13,
        updated_at=NOW()
       RETURNING *`,
      [name, address, phone, email, gstin, fssai,
       cgst_rate, sgst_rate, service_charge,
       receipt_footer, printer_type, currency, timezone]
    );
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.get("/roles", requireRole("admin"), async (req, res, next) => {
  try {
    const { rows } = await db.query("SELECT * FROM roles ORDER BY id");
    res.json(rows);
  } catch (err) { next(err); }
});

router.get("/users", requireRole("admin", "manager"), async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.is_active, u.last_login, r.name AS role
       FROM users u JOIN roles r ON u.role_id = r.id ORDER BY u.name`
    );
    res.json(rows);
  } catch (err) { next(err); }
});

router.post("/users", requireRole("admin"), async (req, res, next) => {
  try {
    const bcrypt = require("bcryptjs");
    const { name, email, phone, password, role_id } = req.body;
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query(
      "INSERT INTO users (name,email,phone,password_hash,role_id) VALUES ($1,$2,$3,$4,$5) RETURNING id,name,email,phone",
      [name, email, phone, hash, role_id]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

module.exports = router;
