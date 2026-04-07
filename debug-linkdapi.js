const https = require('https');

const apiKey = 'dbd66c7fdcmshafd48893538f459p1dfb6ajsnb176fc5b1e5a';
const host = 'linkdapi-best-unofficial-linkedin-api.p.rapidapi.com';

function testSearch() {
    console.log('--- Testing Search API ---');
    const options = {
        method: 'GET',
        hostname: host,
        path: '/api/v1/search/people?keyword=developer',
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
            // console.log('Body:', body.substring(0, 500) + '...'); // Truncate for readability
            console.log('Body:', body);
        });
    });

    req.on('error', (e) => console.error('Request Error:', e));
    req.end();
}

testSearch();
