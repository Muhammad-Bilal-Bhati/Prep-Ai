const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'nvidia/nemotron-3.5-lightning:free';

const requestOpenRouter = async (messages) => {
    const response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ model: MODEL, messages, max_tokens: 500 }),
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

const generateQuestion = async (techStack, difficulty, questionCount) => {
    try {
        const systemPrompt = `You are an expert technical interviewer for a ${techStack} role.
Generate exactly ${questionCount} different ${difficulty} level interview questions.
Return ONLY a raw JSON array of strings, with NO markdown formatting.
Example format: ["Question 1?", "Question 2?", "Question 3?"]`;

        const aiResponse = await requestOpenRouter([
            { role: 'system', content: systemPrompt }
        ]);
        const cleanJson = aiResponse.replace(/```json/g, '').replace(/```/g, '').trim();
        const questions = JSON.parse(cleanJson);

        if (!Array.isArray(questions) || questions.some((question) => typeof question !== 'string')) {
            throw new Error('AI response mein questions ki valid array nahi hai');
        }

        return questions;
    } catch (error) {
        console.error('Question generation error:', error);
        return [`Explain the core principles of ${techStack} and how you use them in a project?`];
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
