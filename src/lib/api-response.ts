import { NextResponse } from "next/server";
import { ZodError, ZodSchema } from "zod";

export type ValidationDetails = {
  fieldErrors?: Record<string, string[]>;
  formErrors?: string[];
};

type ErrorResponseOptions = {
  code?: string;
  details?: ValidationDetails & Record<string, unknown>;
};

export class ApiHttpError extends Error {
  status: number;
  details?: Record<string, unknown>;

  constructor(status: number, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "ApiHttpError";
    this.status = status;
    this.details = details;
  }
}

export function createErrorResponse(
  status: number,
  message: string,
  options: ErrorResponseOptions = {}
) {
  const payload: Record<string, unknown> = { error: message };

  if (options.code) {
    payload.code = options.code;
  }

  if (options.details) {
    payload.details = options.details;
  }

  return NextResponse.json(payload, { status });
}

export function createValidationErrorResponse(
  error: ZodError,
  message = "Validation failed"
) {
  const { fieldErrors, formErrors } = error.flatten((issue) => issue.message);

  return createErrorResponse(400, message, {
    code: "validation_error",
    details: {
      fieldErrors,
      formErrors,
    },
  });
}

export type ParsedBodyResult<T> =
  | { success: true; data: T }
  | { success: false; response: NextResponse };

export async function parseRequestBody<T>(
  req: Request,
  schema: ZodSchema<T>
): Promise<ParsedBodyResult<T>> {
  try {
    const raw = await readRequestBody(req);
    const parsed = schema.safeParse(raw);

    if (!parsed.success) {
      return {
        success: false,
        response: createValidationErrorResponse(parsed.error),
      };
    }

    return { success: true, data: parsed.data };
  } catch (err) {
    if (err instanceof ApiHttpError) {
      return {
        success: false,
        response: createErrorResponse(err.status, err.message, {
          details: err.details,
        }),
      };
    }

    throw err;
  }
}

async function readRequestBody(req: Request) {
  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      return await req.json();
    } catch (err) {
      throw new ApiHttpError(400, "Invalid JSON payload");
    }
  }

  if (contentType.includes("application/x-www-form-urlencoded")) {
    const formData = await req.formData();
    return Object.fromEntries(formData.entries());
  }

  if (!contentType) {
    throw new ApiHttpError(415, "Missing Content-Type header");
  }

  throw new ApiHttpError(415, `Unsupported content-type: ${contentType}`);
}
