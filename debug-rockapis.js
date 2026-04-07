const https = require('https');

const apiKey = 'dbd66c7fdcmshafd48893538f459p1dfb6ajsnb176fc5b1e5a';
const host = 'linkedin-data-api.p.rapidapi.com';

function testSearch() {
    console.log('--- Testing RockApis Search ---');
    const options = {
        method: 'GET',
        hostname: host,
        path: '/search-people?keywords=developer',
        headers: {
            'x-rapidapi-key': apiKey,
            'x-rapidapi-host': host
        }
    };

    const req = https.request(options, (res) => {
        let chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
            const body = Buffer.concat(chunks).toString();
            console.log('Status Code:', res.statusCode);
            try {
                const json = JSON.parse(body);
                if (json.items) {
                    console.log('Candidates found:', json.items.length);
                    console.log('First candidate:', JSON.stringify(json.items[0], null, 2));
                } else if (Array.isArray(json)) {
                    console.log('Candidates found (Array):', json.length);
                } else {
                    console.log('Response:', JSON.stringify(json, null, 2));
                }
            } catch (e) {
                console.log('Raw Body:', body);
            }
        });
    });

    req.on('error', (e) => console.error('Request Error:', e));
    req.end();
}

testSearch();
