import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

interface ImproveRequestBody {
  text?: unknown;
  title?: unknown;
  category?: unknown;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
  };
}

export async function POST(request: Request) {
  try {
    // 1. Verify authenticated user session via existing Supabase SSR client
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Please sign in to use AI text improvement.' },
        { status: 401 }
      );
    }

    // 2. Read server-only Gemini API key (never exposed to browser)
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY to .env.local.',
        },
        { status: 500 }
      );
    }

    // 3. Parse and validate input
    let body: ImproveRequestBody;
    try {
      body = (await request.json()) as ImproveRequestBody;
    } catch {
      return NextResponse.json(
        { error: 'Invalid request body.' },
        { status: 400 }
      );
    }

    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const category =
      typeof body.category === 'string' ? body.category.trim() : '';

    if (!rawText) {
      return NextResponse.json(
        { error: 'Please enter a course description before improving with AI.' },
        { status: 400 }
      );
    }

    if (rawText.length > 2000) {
      return NextResponse.json(
        { error: 'Description is too long (maximum 2000 characters).' },
        { status: 400 }
      );
    }

    // 4. Call Google Gemini API from the server
    const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    const prompt = [
      'Rewrite the following LMS course description to be clear, engaging, and professional.',
      'Keep it concise (2 to 4 sentences), preserve the original meaning, and return ONLY the improved description text with no quotes, markdown, or extra commentary.',
      title ? `Course Title: ${title}` : '',
      category ? `Category: ${category}` : '',
      `Draft Description: ${rawText}`,
    ]
      .filter(Boolean)
      .join('\n');

    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      }),
    });

    const data = (await geminiRes.json().catch(() => null)) as
      | GeminiResponse
      | null;

    if (!geminiRes.ok) {
      const status = geminiRes.status;
      if (status === 401 || status === 403) {
        return NextResponse.json(
          { error: 'Invalid or unauthorized Gemini API key.' },
          { status: 502 }
        );
      }
      if (status === 429) {
        return NextResponse.json(
          {
            error:
              'Gemini API rate limit reached. Please wait a moment and try again.',
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          error:
            data?.error?.message ||
            'Gemini API could not process the request. Please try again.',
        },
        { status: 502 }
      );
    }

    const improvedText =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? '')
        .join('')
        .trim() ?? '';

    if (!improvedText) {
      return NextResponse.json(
        { error: 'Gemini returned an empty response. Please try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json({ improvedText });
  } catch {
    return NextResponse.json(
      {
        error:
          'Unable to reach the Gemini API. Check your internet connection and try again.',
      },
      { status: 500 }
    );
  }
}
