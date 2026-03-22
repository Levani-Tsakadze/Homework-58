const router = require("express").Router();
const fr = require("../controllers/friendRequest.controller");
const verify = require("../middleware/auth.middleware");

router.post("/send/:toUserId", verify, fr.send);
router.put("/accept/:id", verify, fr.acceptFriendRequest);
router.put("/reject/:id", verify, fr.rejectFriendRequest);
router.delete("/cancel/:id", verify, fr.cancel);
router.get("/pending", verify, fr.getPending);
router.get("/sent", verify, fr.getSent);
router.get("/friends", verify, fr.getFriends);
router.get("/status/:userId", verify, fr.getStatus);

module.exports = router;
