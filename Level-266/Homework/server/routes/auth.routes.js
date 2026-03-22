const router = require("express").Router();
const auth = require("../controllers/auth.controller");
const verify = require("../middleware/auth.middleware");

router.post("/signup", auth.signup);
router.post("/login", auth.login);
router.get("/autologin", verify, auth.autologin);
router.post("/logout", verify, auth.logout);

module.exports = router;
