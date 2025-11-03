import { NextResponse } from "next/server";
import Groq from "groq-sdk";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GROQ_API_KEY is not configured" }, { status: 500 });
    }

    const payload = await req.json().catch(() => null);
    const messages = Array.isArray(payload?.messages) ? payload.messages : [];

    const filteredMessages: ChatMessage[] = messages
      .filter(
        (msg: any) =>
          msg &&
          typeof msg === "object" &&
          typeof msg.role === "string" &&
          typeof msg.content === "string" &&
          ["user", "assistant", "system"].includes(msg.role) &&
          msg.content.trim().length > 0
      )
      .slice(-12); // keep recent turns

    const conversation = [...filteredMessages];
    while (
      conversation.length > 0 &&
      conversation[0].role !== "user" &&
      conversation[0].role !== "system"
    ) {
      conversation.shift();
    }

    const groqMessages = [
      {
        role: "system" as const,
        content:
          "You are the JobPilot copilot. Answer succinctly, reference dashboard features when helpful, and suggest next actions the user can take inside the app. If you don't know something, say so.",
      },
      ...conversation,
    ];

    if (conversation.length === 0 || !conversation.some((msg) => msg.role === "user")) {
      return NextResponse.json({ error: "No valid messages provided" }, { status: 400 });
    }

    const groq = new Groq({ apiKey });
    const model = process.env.GROQ_CHAT_MODEL || "llama-3.1-8b-instant";

    const completion = await groq.chat.completions.create({
      model,
      temperature: 0.4,
      max_tokens: 768,
      messages: groqMessages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
    });

    const assistantMessage = completion.choices?.[0]?.message?.content?.trim();

    if (!assistantMessage) {
      return NextResponse.json(
        { error: "Groq did not return a response" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      message: {
        role: "assistant",
        content: assistantMessage,
      },
    });
  } catch (err: any) {
    const status =
      (typeof err?.status === "number" && err.status >= 400 && err.status < 600
        ? err.status
        : typeof err?.response?.status === "number"
        ? err.response.status
        : 500);
    const reason =
      err?.response?.data?.error ||
      err?.response?.statusText ||
      err?.message ||
      "Unknown error";
    console.error("CHAT_WIDGET_ERROR:", reason, err);
    return NextResponse.json(
      { error: "Unable to process chat request", details: { message: String(reason) } },
      { status }
    );
  }
}
export const runtime = "nodejs";
