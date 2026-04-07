import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { resumeText } = await req.json();

    if (!resumeText) {
      return NextResponse.json({ error: 'Resume text is required' }, { status: 400 });
    }

    const response = await fetch('https://ai-resume-builder-cv-checker-resume-rewriter-api.p.rapidapi.com/generateResume', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-rapidapi-host': 'ai-resume-builder-cv-checker-resume-rewriter-api.p.rapidapi.com',
        'x-rapidapi-key': 'dbd66c7fdcmshafd48893538f459p1dfb6ajsnb176fc5b1e5a',
        'x-usiapps-req': 'true',
      },
      body: JSON.stringify({ resumeText }),
    });

    if (!response.ok) {
        const errorData = await response.json();
        return NextResponse.json({ error: errorData.message || 'Failed to generate resume' }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Resume Generation Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
