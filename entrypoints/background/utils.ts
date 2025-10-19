async function wait(ms: number) {
  return new Promise((re) => setTimeout(re, ms));
}
/** only returns a response when the response code is 2XX */
export async function retryFetch(url: string, retries = 3) {
  const errors = [];
  for (let i = 0; i < retries; i++) {
    if (i > 0) await wait(2000);
    try {
      const response = await fetch(url);
      if (!response.ok) {
        errors.push(
          "Fetch failed: " + response.status + " " + response.statusText
        );
        continue;
      }
      return response;
    } catch (e) {
      errors.push(e);
    }
  }
  throw new Error(JSON.stringify(errors));
}
