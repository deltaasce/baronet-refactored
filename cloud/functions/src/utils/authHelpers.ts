export function verifyIoTApiKey(apiKey: string | string[] | undefined): boolean {
  const expectedKey = process.env.IOT_API_KEY;
  if (!expectedKey) {
    console.error('IOT_API_KEY environment variable not set');
    return false;
  }
  return apiKey === expectedKey;
}
