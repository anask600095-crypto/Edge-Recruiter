import { NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
    try {
        const { resumeText } = await req.json();

        if (!resumeText) {
            return NextResponse.json(
                { error: 'Resume text is required' },
                { status: 400 }
            );
        }

        const completion = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [
                {
                    role: "system",
                    content: "You are an expert resume writer and career coach. Your task is to take a raw resume text and enhance it. Improve the grammar, making the language more professional and impactful. Use action verbs and quantify achievements where possible. Do not invent facts, but polish the existing content to make it shine. Return only the enhanced resume text.",
                },
                {
                    role: "user",
                    content: `Please enhance the following resume text:\n\n${resumeText}`,
                },
            ],
            temperature: 0.7,
        });

        const enhancedText = completion.choices[0].message.content;

        return NextResponse.json({ enhancedText });
    } catch (error) {
        console.error('Error enhancing resume:', error);
        return NextResponse.json(
            { error: 'Failed to enhance resume' },
            { status: 500 }
        );
    }
}
