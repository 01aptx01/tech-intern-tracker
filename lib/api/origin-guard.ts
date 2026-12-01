export function isValidMutationRequest(request: Request) {
  const appOrigin = process.env.APP_ORIGIN || 'http://127.0.0.1:3000';
  return (
    request.headers.get('origin') === appOrigin &&
    request.headers.get('x-requested-with') === 'tech-intern-tracker' &&
    request.headers
      .get('content-type')
      ?.toLowerCase()
      .startsWith('application/json') === true
  );
}
