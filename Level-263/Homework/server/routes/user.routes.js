const router = require("express").Router();
const users = require("../controllers/user.controller");

router.get("/", users.getAll);
router.get("/search", users.search);
router.get("/:id", users.getById);

module.exports = router;
