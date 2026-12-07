const express = require('express');
const router = express.Router();
const { startInterview,submitAnswer,getInterviewReport,getInterviewHistory } = require('../Controllers/interviewController');
const { protect } = require('../Middleware/authMiddleware');



router.post('/start',protect,startInterview);
router.post('/submit',protect, submitAnswer);

router.get('/history',protect, getInterviewHistory);
router.get('/report/:id',protect, getInterviewReport);
module.exports = router;