const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://hvcsmomptvdpdwyvejuf.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2Y3Ntb21wdHZkcGR3eXZlanVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5ODk3MTcsImV4cCI6MjA4MTU2NTcxN30.D8BVNNuhgVmVkyj36qPjlwg-_IgZSHntVIegQ9KBBdU';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkBuckets() {
    const { data, error } = await supabase.storage.listBuckets();
    if (error) {
        console.error('Error listing buckets:', error);
        return;
    }
    console.log('Available buckets:', data.map(b => b.name));
}

checkBuckets();
