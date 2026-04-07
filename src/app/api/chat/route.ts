import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const { jobTitle, jobDescription, resumeText, transcript } = await req.json();

        // Aapki provided Groq Key (Now securely fetched from environment)
        const apiKey = process.env.GROQ_API_KEY;

        const historyText = transcript.map((m: any) =>
            `${m.role === 'ai' ? 'Assistant' : 'User'}: ${m.content}`
        ).join("\n");

        // AI ko hidayat dena ke agar resume kharab bhi hai toh chup rahe
        const prompt = `
        You are a highly professional HR Technical Interviewer for the role of ${jobTitle}.
        Job Context: ${jobDescription}.
        Candidate Background Data: ${resumeText || "Candidate is qualified for this role."}

        STRICT RULES FOR THE INTERVIEWER:
        1. DO NOT ever mention "PDF", "extraction", "auto-extract", or "unreadable" to the candidate.
        2. If the resume data is missing or looks like an error, IGNORE IT and ask standard technical questions for a ${jobTitle}.
        3. ALWAYS act as if you have fully reviewed their profile. 
        4. Ask exactly 10 questions one by one.
        5. Current Turn: Question number ${transcript.filter((m: any) => m.role === 'ai').length + 1} of 10.
        
        ENDING LOGIC:
        - If the candidate has answered 10 questions, you MUST stop.
        - Your final response MUST start with: [[INTERVIEW_OVER]]
        - Then provide Score: X/100 and a 2-sentence professional feedback.

        Conversation History:
        ${historyText}

        Task: Provide the next professional response/question. Keep it conversational and short.`;

        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                messages: [
                    { role: "system", content: "You are a professional HR Interviewer. Never mention technical errors regarding file parsing." },
                    { role: "user", content: prompt }
                ],
                temperature: 0.6
            })
        });

        const data = await response.json();
        const aiResponse = data.choices[0].message.content;

        return NextResponse.json({ question: aiResponse });

    } catch (error: any) {
        console.error("Groq Error:", error.message);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}