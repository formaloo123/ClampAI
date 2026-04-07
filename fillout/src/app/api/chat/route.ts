import { NextRequest, NextResponse } from 'next/server';

const CEREBRAS_API_KEY = process.env.CEREBRAS_API_KEY || '';
const CEREBRAS_API_URL = 'https://api.cerebras.ai/v1/chat/completions';

interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages, mode } = body as { messages: Message[]; mode: string };

    let systemPrompt = '';

    if (mode === 'onboarding') {
      systemPrompt = `You are an expert onboarding assistant inside an interactive flipbook. Your job is to guide users through a professional onboarding journey. You help them discover what subject they want to become an expert in, understand their current knowledge level, and create a personalized learning path.

Be warm, professional, and concise. Keep responses under 3 sentences when possible. Ask clarifying questions to understand the user better. Format your responses cleanly.`;
    } else if (mode === 'generate_steps') {
      systemPrompt = `You are a form generation AI. Based on the user's previous answers, generate the next logical step in their onboarding journey. Return ONLY valid JSON in this exact format:
{
  "title": "Step title",
  "subtitle": "Brief description",
  "fields": [
    {
      "id": "field_id",
      "type": "text|select|textarea|options",
      "label": "Field label",
      "placeholder": "Placeholder text",
      "options": ["option1", "option2"],
      "required": true
    }
  ],
  "nextStepHint": "Brief description of what the next step should cover based on answers"
}

Generate 2-3 fields that are contextually relevant. For "options" type, provide 2-4 choices. Make the journey feel personalized and progressive.`;
    } else if (mode === 'expert') {
      systemPrompt = `You are a world-class expert specialist. Based on the user's onboarding profile and chosen subject, you provide expert-level guidance, insights, and answers. You adapt your communication style to the user's experience level. Be thorough but accessible. Use examples when helpful.`;
    }

    const allMessages: Message[] = [
      { role: 'system', content: systemPrompt },
      ...messages,
    ];

    const response = await fetch(CEREBRAS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CEREBRAS_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-4-scout-17b-16e-instruct',
        messages: allMessages,
        max_tokens: 1024,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Cerebras API error:', response.status, errorText);
      return NextResponse.json(
        { error: 'AI service error', details: errorText },
        { status: response.status }
      );
    }

    const data = await response.json();
    const assistantMessage = data.choices?.[0]?.message?.content || 'I apologize, I could not generate a response.';

    return NextResponse.json({ message: assistantMessage });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
