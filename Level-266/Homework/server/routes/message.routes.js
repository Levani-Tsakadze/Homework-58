const router = require("express").Router();
const messages = require("../controllers/message.controller");
const verify = require("../middleware/auth.middleware");

router.get("/conversations", verify, messages.getConversations);
router.get("/:friendId", verify, messages.getConversation);
router.post("/:friendId", verify, messages.send);
router.put("/read/:friendId", verify, messages.markRead);

module.exports = router;
