// This script runs in the MAIN world and has access to page variables and cookies
export default defineContentScript({
  matches: ['*://*.mathacademy.com/*', '*://mathacademy.com/*'],
  world: 'MAIN',
  main() {
    console.log('[Math Academy Stats] MAIN world script loaded');

    // Listen for requests from the isolated world script
    window.addEventListener('message', async (event) => {
      // Only accept messages from same window
      if (event.source !== window) return;

      if (event.data.type === 'GET_MATH_ACADEMY_IDS_REQUEST') {
        console.log('[Math Academy Stats] Received request for IDs');

        // Access page variables
        const win = window as any;
        const result = {
          type: 'GET_MATH_ACADEMY_IDS_RESPONSE',
          studentId: typeof win.studentId !== 'undefined' ? win.studentId : null,
          courseId: typeof win.courseId !== 'undefined' ? win.courseId : null
        };

        console.log('[Math Academy Stats] Sending IDs:', result);
        window.postMessage(result, '*');
      }

      // Handle API fetch requests - this runs in page context with container cookies
      if (event.data.type === 'FETCH_API_REQUEST') {
        const { requestId, url, options } = event.data;
        console.log('[Math Academy Stats] Fetching API:', url);

        try {
          const response = await fetch(url, {
            ...options,
            credentials: 'include'  // Uses page context cookies (container-aware)
          });

          if (!response.ok) {
            window.postMessage({
              type: 'FETCH_API_RESPONSE',
              requestId,
              error: `HTTP ${response.status} ${response.statusText}`,
              status: response.status
            }, '*');
            return;
          }

          const data = await response.json();
          window.postMessage({
            type: 'FETCH_API_RESPONSE',
            requestId,
            data,
            status: response.status
          }, '*');
        } catch (err) {
          window.postMessage({
            type: 'FETCH_API_RESPONSE',
            requestId,
            error: err instanceof Error ? err.message : String(err)
          }, '*');
        }
      }
    });
  },
});
