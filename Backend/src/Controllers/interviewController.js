const InterviewModel = require('../Models/interviewModel');
const { generateQuestion, evaluateAnswer } = require("../services/aiService");
const { redisClient } = require("../Config/redis");

const popCachedQuestion = async (cacheKey) => {
    if (!redisClient.isOpen) return null;

    try {
        return await redisClient.lPop(cacheKey);
    } catch (error) {
        console.error("Redis cache read failed:", error);
        return null;
    }
};

const cacheQuestions = async (cacheKey, questions) => {
    if (!redisClient.isOpen || questions.length === 0) return;

    try {
        await redisClient.rPush(cacheKey, questions);
        await redisClient.expire(cacheKey, 3600);
    } catch (error) {
        console.error("Redis cache write failed:", error);
    }
};

const startInterview = async (req, res) => {
    const { techStack, difficulty, questionCount = 5 } = req.body;

    try {
        if (typeof techStack !== "string" || !techStack.trim()) {
            return res.status(400).json({ message: "techStack is required" });
        }

        const difficultyLevel = difficulty || "beginner";
        const cacheKey = `question:${techStack.toLowerCase()}-${difficultyLevel}`;
        const userId = req.user.id;
        let questionToAsk = "";
        let remainingQuestions = [];

        questionToAsk = await popCachedQuestion(cacheKey);

        if (questionToAsk) {
            console.log("⚡ Question fetched from Redis List! (Balti se nikala)");
            const questionsNeeded = Math.max(0, questionCount - 1);
            if (questionsNeeded > 0) {
                remainingQuestions = await generateQuestion(
                    techStack,
                    difficultyLevel,
                    questionsNeeded,
                    [questionToAsk]
                );
            }
        } else {
            console.log("Redis unavailable or empty. Fetching questions from AI...");

            const aiQuestionsArray = await generateQuestion(techStack, difficultyLevel, questionCount);

            questionToAsk = aiQuestionsArray[0];
            if (!questionToAsk) {
                throw new Error("AI ne koi question generate nahi kiya");
            }

            remainingQuestions = aiQuestionsArray.slice(1);
            await cacheQuestions(cacheKey, remainingQuestions);
        }

        const interview = new InterviewModel({
            userId,
            techStack,
            difficulty: difficultyLevel,
            totalQuestionsLimit: questionCount,
            pendingQuestions: remainingQuestions,
            qaList: [
                {
                    question: questionToAsk,
                    userAnswer: "",
                    aiFeedback: "",
                    score: 0
                }
            ]
        });

        await interview.save();

        res.status(200).json({
            message: "Interview started successfully",
            interviewId: interview._id,
            question: questionToAsk
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const submitAnswer = async (req, res) => {
    const { interviewId, answer } = req.body;
    const timedOut = req.body.timedOut === true;

    try {
        if (!interviewId || (!timedOut && (typeof answer !== "string" || !answer.trim()))) {
            return res.status(400).json({ message: "interviewId aur answer dono zaroori hai" });
        }

        const interview = await InterviewModel.findOne({
            _id: interviewId,
            userId: req.user.id
        });
        if (!interview) {
            return res.status(404).json({ message: "Interview nahi mila" });
        }

        const currentq = interview.qaList[interview.qaList.length - 1];
        const questiontoanswer = currentq.question;

        const evaluation = timedOut
            ? { score: 0, feedback: "Time limit reached. This question received 0 points." }
            : await evaluateAnswer(questiontoanswer, answer.trim(), interview.techStack);

        currentq.userAnswer = timedOut ? "" : answer.trim();
        currentq.aiFeedback = evaluation.feedback;
        currentq.score = evaluation.score;
        currentq.timedOut = timedOut;
        interview.overAllScore += evaluation.score;

        let nextquestion = null;
        let isCompleted = false;

        if (interview.qaList.length < interview.totalQuestionsLimit) {
            nextquestion = interview.pendingQuestions[0];

            if (!nextquestion) {
                console.log("Interview question queue empty. Fetching a distinct question from AI...");
                const seenQuestions = interview.qaList.map((qa) => qa.question);
                const aiArray = await generateQuestion(
                    interview.techStack,
                    interview.difficulty,
                    1,
                    seenQuestions
                );
                nextquestion = aiArray[0];
            } else {
                interview.pendingQuestions = interview.pendingQuestions.slice(1);
            }

            interview.qaList.push({
                question: nextquestion,
                userAnswer: "",
                aiFeedback: "",
                score: 0
            });
        } else {
            isCompleted = true;
            interview.status = "completed";
            console.log("✅ Interview completed");
        }

        await interview.save();

        res.status(200).json({
            message: timedOut ? "Time limit reached" : "Answer submitted successfully",
            feedback: evaluation.feedback,
            score: evaluation.score,
            overallScore: interview.overAllScore,
            nextQuestion: nextquestion,
            isCompleted,
            timedOut
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const getInterviewReport = async (req, res) => {
    const { id } = req.params;

    try {
        if (!id) {
            return res.status(400).json({ message: "Interview ID is required" });
        }

        const userInterview = await InterviewModel.findOne({
            _id: id,
            userId: req.user.id
        });
        if (!userInterview) {
            return res.status(404).json({ message: "Interview not found" });
        }

        res.status(200).json({
            message: "Interview report fetched successfully",
            data: userInterview
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const getInterviewHistory = async (req, res) => {
    try {
        const interviews = await InterviewModel.find({
            userId: req.user.id,
            status: "completed"
        }).sort({ updatedAt: -1 });

        res.status(200).json({
            message: "Interview history fetched successfully",
            data: interviews
        });
    } catch (err) {
        console.error("Interview history error:", err);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

module.exports = { startInterview, submitAnswer, getInterviewReport, getInterviewHistory };