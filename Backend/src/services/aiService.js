const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'nvidia/nemotron-3.5-lightning:free';
const FALLBACK_QUESTION_TEMPLATES = [
    'Explain the core principles of {techStack} and when you would use them.',
    'How would you diagnose and resolve a performance issue in a {techStack} application?',
    'Describe a project where you used {techStack}. What trade-offs did you make?',
    'How do you test code written with {techStack}, and what do you prioritize?',
    'How would you handle an unexpected error in a production {techStack} application?',
    'What security risks should developers consider when building with {techStack}?',
    'How would you structure a maintainable application using {techStack}?',
    'How do you investigate a bug that only appears intermittently in a {techStack} project?',
    'What would you review before deploying a {techStack} change to production?',
    'How would you improve the reliability of a service built with {techStack}?'
];

const normalizeQuestion = (question) => question.trim().toLowerCase().replace(/\s+/g, ' ');

const uniqueQuestions = (questions, excludedQuestions = []) => {
    const seen = new Set(excludedQuestions.map(normalizeQuestion));

    return questions.filter((question) => {
        if (typeof question !== 'string' || !question.trim()) return false;
        const normalized = normalizeQuestion(question);
        if (seen.has(normalized)) return false;
        seen.add(normalized);
        return true;
    });
};

const fallbackQuestions = (techStack, questionCount, excludedQuestions = []) => {
    const candidates = FALLBACK_QUESTION_TEMPLATES.map((template) =>
        template.replaceAll('{techStack}', techStack)
    );
    const questions = uniqueQuestions(candidates, excludedQuestions);
    return questions.slice(0, questionCount);
};

const requestOpenRouter = async (messages) => {
    const response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ model: MODEL, messages, max_tokens: 1200 }),
        signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
        throw new Error(`OpenRouter request failed with status ${response.status}`);
    }

    const data = await response.json();
    if (!data.choices?.length || typeof data.choices[0].message?.content !== 'string') {
        throw new Error('AI ne koi response nahi diya');
    }

    return data.choices[0].message.content.trim();
};

const generateQuestion = async (techStack, difficulty, questionCount, excludedQuestions = []) => {
    try {
        const systemPrompt = `You are an expert technical interviewer for a ${techStack} role.
Generate exactly ${questionCount} different ${difficulty} level interview questions.
Do not repeat or paraphrase any of these questions: ${JSON.stringify(excludedQuestions)}
Return ONLY a raw JSON array of strings, with NO markdown formatting.
Example format: ["Question 1?", "Question 2?", "Question 3?"]`;

        const aiResponse = await requestOpenRouter([
            { role: 'system', content: systemPrompt }
        ]);
        const cleanJson = aiResponse.replace(/```json/g, '').replace(/```/g, '').trim();
        const questions = JSON.parse(cleanJson);

        if (!Array.isArray(questions)) {
            throw new Error('AI response mein questions ki valid array nahi hai');
        }

        const distinctQuestions = uniqueQuestions(questions, excludedQuestions).slice(0, questionCount);
        if (distinctQuestions.length === questionCount) return distinctQuestions;

        const neededQuestions = questionCount - distinctQuestions.length;
        return [
            ...distinctQuestions,
            ...fallbackQuestions(techStack, neededQuestions, [...excludedQuestions, ...distinctQuestions])
        ];
    } catch (error) {
        console.error('Question generation error:', error);
        return fallbackQuestions(techStack, questionCount, excludedQuestions);
    }
};

const evaluateAnswer = async (question, userAnswer, techStack) => {
    try {
        const systemPrompt = `You are a strict and expert technical interviewer for a ${techStack} role.

Question Asked: "${question}"
Candidate's Answer: "${userAnswer}"

Evaluate the answer strictly. Point out what is correct, what is missing, and if there are any misconceptions.

You MUST return the result ONLY as a raw JSON object with NO markdown formatting, NO backticks, and NO extra text.
Use exactly this structure:
{
    "score": <number between 1 to 10>,
    "feedback": "<short constructive feedback, 2-3 sentences max>"
}`;

        const aiResponse = await requestOpenRouter([
            { role: 'system', content: systemPrompt }
        ]);
        const cleanJson = aiResponse.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleanJson);
    } catch (error) {
        console.error('Evaluator error:', error);
        return {
            score: 5,
            feedback: 'Answer received, but AI evaluation failed temporarily. Keep up the good work.'
        };
    }
};

module.exports = { generateQuestion, evaluateAnswer };
