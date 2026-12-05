export function isValidMutationRequest(
  request: Request,
  contentType: 'application/json' | 'multipart/form-data' = 'application/json',
) {
  const appOrigin = process.env.APP_ORIGIN || 'http://127.0.0.1:3000';
  return (
    request.headers.get('origin') === appOrigin &&
    request.headers.get('x-requested-with') === 'tech-intern-tracker' &&
    request.headers
      .get('content-type')
      ?.toLowerCase()
      .split(';', 1)[0].trim() === contentType
  );
}
