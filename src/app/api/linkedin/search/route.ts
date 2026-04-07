import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { requirements } = await req.json();

        if (!requirements || !Array.isArray(requirements)) {
            return NextResponse.json({ error: 'Requirements are required' }, { status: 400 });
        }

        const query = requirements.join(' ');
        console.log(`Searching LinkedIn for: ${query}`);

        // RockApis Configuration
        // Endpoint: /search-people
        const url = new URL('https://linkedin-data-api.p.rapidapi.com/search-people');
        url.searchParams.append('keywords', query);
        // url.searchParams.append('start', '0'); // Optional

        const realResponse = await fetch(url.toString(), {
            method: 'GET',
            headers: {
                'x-rapidapi-host': 'linkedin-data-api.p.rapidapi.com',
                'x-rapidapi-key': 'dbd66c7fdcmshafd48893538f459p1dfb6ajsnb176fc5b1e5a'
            }
        });

        if (!realResponse.ok) {
            console.warn('Real LinkedIn API call failed. Falling back to simulated data.');
            // ... (Keep existing fallback logic)
            const mockCandidates = Array.from({ length: 20 }, (_, i) => ({
                id: `cand_${i + 1}`,
                name: `Candidate ${i + 1}`,
                headline: `${requirements[i % requirements.length]} Specialist | Experienced Developer`,
                location: 'Global',
                matchScore: Math.floor(Math.random() * 30) + 70,
                profileUrl: `https://www.linkedin.com/in/candidate-${i + 1}`,
                skills: requirements.slice(0, 3)
            }));
            return NextResponse.json({ candidates: mockCandidates, note: 'Simulated data (API Error)' });
        }

        const data = await realResponse.json();

        // RockApis response structure: { success: true, data: { items: [ ... ] } } or similar
        // We'll inspect and map accordingly. Typically RockApis returns data directly or in a nested property.
        // Based on playground, let's assume `data` is an array or `data.items`.
        // Actually common RockApis structure is { items: [...] } or just [...]
        // Let's coerce safely.

        const items = Array.isArray(data) ? data : (data.items || data.data || []);

        const candidates = items.map((item: any, i: number) => ({
            id: item.urn || item.public_id || `cand_${i}`,
            name: item.fullName || `${item.firstName} ${item.lastName}` || 'LinkedIn Member',
            headline: item.jobTitle || item.headline || 'Professional',
            location: item.location || 'Global',
            matchScore: 95 - i,
            profileUrl: item.url || (item.public_id ? `https://www.linkedin.com/in/${item.public_id}` : '#'),
            skills: requirements.slice(0, 2)
        }));

        return NextResponse.json({ candidates });
    } catch (error: any) {
        console.error('LinkedIn Search Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
