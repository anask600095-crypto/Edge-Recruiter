import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { linkedinUrl } = await req.json();

        if (!linkedinUrl) {
            return NextResponse.json({ error: 'LinkedIn URL is required' }, { status: 400 });
        }

        // RockApis Configuration
        // Endpoint: /get-profile-data-by-url
        // We expect 'linkedinUrl' to be provided. Use it directly.
        const url = new URL('https://linkedin-data-api.p.rapidapi.com/get-profile-data-by-url');
        // Ensure URL matches RockApis expectations (e.g. might need to be a full URL, not just username)
        // If input is just 'ryanroslansky', we might need to assume a format or use a different endpoint.
        // However, our search returns full URLs (or constructs them), so linkedinUrl should be correct.

        // Fallback: If url doesn't look like a URL, treat it as username and use root endpoint? 
        // Let's stick to get-profile-data-by-url or fallback to a username construct.
        let targetUrl = linkedinUrl;
        if (!linkedinUrl.includes('linkedin.com/in/')) {
            // Assume username
            targetUrl = `https://www.linkedin.com/in/${linkedinUrl}`;
        }

        url.searchParams.append('url', targetUrl);

        console.log(`Fetching profile for URL: ${targetUrl}`);

        const realResponse = await fetch(url.toString(), {
            method: 'GET',
            headers: {
                'x-rapidapi-host': 'linkedin-data-api.p.rapidapi.com',
                'x-rapidapi-key': 'dbd66c7fdcmshafd48893538f459p1dfb6ajsnb176fc5b1e5a'
            }
        });

        if (!realResponse.ok) {
            throw new Error('Failed to fetch full profile');
        }

        const data = await realResponse.json();

        // Map RockApis response (usually very standard schema) to our expected format
        const formattedData = {
            full_name: `${data.firstName || ''} ${data.lastName || ''}`,
            headline: data.headline,
            about: data.summary,
            experiences: (data.experience || []).map((e: any) => ({
                title: e.title,
                company: e.companyName || e.company?.name, // Check both
                date_range: `${e.start?.year || ''} - ${e.end?.year || 'Present'}`
            })),
            educations: (data.education || []).map((e: any) => ({
                school: e.schoolName || e.school?.name,
                degree: e.degreeName,
                field_of_study: e.fieldOfStudy,
                date_range: `${e.start?.year || ''} - ${e.end?.year || ''}`
            })),
            skills: (data.skills || []).map((s: any) => s.name)
        };

        return NextResponse.json(formattedData);

    } catch (error: any) {
        console.error('Profile Fetch API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
