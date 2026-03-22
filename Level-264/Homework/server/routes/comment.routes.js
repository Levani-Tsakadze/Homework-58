const router = require("express").Router();
const comments = require("../controllers/comment.controller");
const verify = require("../middleware/auth.middleware");

router.post("/:postId", verify, comments.create);
router.get("/:postId", comments.getByPost);
router.delete("/:id", verify, comments.remove);

module.exports = router;
