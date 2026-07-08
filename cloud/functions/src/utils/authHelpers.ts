export function verifyIoTApiKey(apiKey: string | string[] | undefined): boolean {
  const expectedKey = process.env.IOT_API_KEY || 'hardcoded-beta-key-replace-in-prod';
  return apiKey === expectedKey;
}
