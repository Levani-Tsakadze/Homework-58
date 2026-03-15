const router = require("express").Router();
const posts = require("../controllers/post.controller");
const verify = require("../middleware/auth.middleware");

router.post("/", verify, posts.create);
router.get("/", posts.getAll);
router.get("/:id", posts.getById);
router.put("/:id", verify, posts.update);
router.delete("/:id", verify, posts.remove);

module.exports = router;
