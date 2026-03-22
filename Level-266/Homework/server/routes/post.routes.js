const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const posts = require("../controllers/post.controller");
const verify = require("../middleware/auth.middleware");

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "../uploads")),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

router.post("/", verify, upload.single("image"), posts.create);
router.get("/", posts.getAll);
router.get("/my", verify, posts.getMyPosts);
router.get("/user/:userId", posts.getByUser);
router.get("/:id", posts.getById);
router.put("/:id/like", verify, posts.likeToggle);
router.put("/:id", verify, posts.update);
router.delete("/:id", verify, posts.remove);

module.exports = router;
