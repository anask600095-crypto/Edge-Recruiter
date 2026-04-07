import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// Modern officeparser use kar rahe hain
const officeParser = require('officeparser');

export async function POST(req: Request) {
    try {
        const formData = await req.formData();
        const file = formData.get('file') as File;
        const jobId = formData.get('jobId');
        const userId = formData.get('userId');

        if (!file || !jobId || !userId) return NextResponse.json({ error: "Data missing" }, { status: 400 });

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        let resumeText = "";

        try {
            // EK HI FUNCTION: PDF aur DOCX dono ka text nikal dega
            // Isme koi DOMMatrix error nahi aata
            resumeText = await officeParser.parseOfficeAsync(buffer);
            console.log("Text extracted successfully with officeparser");
        } catch (parseError) {
            console.error("Extraction error:", parseError);
            resumeText = "Candidate resume content is in the uploaded file.";
        }

        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );

        const fileName = `${userId}-${Date.now()}-${file.name.replace(/\s+/g, '_')}`;

        // 1. Storage Upload
        await supabase.storage.from('resumes').upload(fileName, buffer, { contentType: file.type });
        const { data: { publicUrl } } = supabase.storage.from('resumes').getPublicUrl(fileName);

        // 2. Database Save
        const { data: appData, error: appError } = await supabase.from('applications').insert({
            job_id: jobId,
            candidate_id: userId,
            resume_url: publicUrl,
            resume_text: resumeText || "Resume content attached.",
            status: 'applied'
        }).select().single();

        if (appError) throw appError;

        return NextResponse.json({ success: true, appId: appData.id });

    } catch (error: any) {
        console.error("Fatal API Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}