export async function extractTextFromPdf(buffer) {
  const result = await pdf(buffer);
  return result.text;
}