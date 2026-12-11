'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs'); // file system - read/write html and css files
const path = require('path'); // ensuring correctness OS level
const net = require('net'); // creating TCP servers

const LAN_MODE = process.env.EDUSHIELD_LAN_LAB === '1';
const HOST = LAN_MODE ? process.env.EDUSHIELD_HOST : '127.0.0.1'; //if LAN mode is not true then it will redirect it to localhost ip address
const HTTP_PORT = 8080;
const HTTPS_PORT = 8443;
const MAX_BODY_BYTES = 8 * 1024; //request body is max 8 kilo-bytes
const PUBLIC_DIR = path.join(__dirname, 'public'); // path to public folder 
const CERT_DIR = path.join(__dirname, 'certs'); // path to security key
const CERT_PATH = path.join(CERT_DIR, 'localhost-cert.pem'); // path to public key
const KEY_PATH = path.join(CERT_DIR, 'localhost-key.pem'); // path to private key

//Frontend Assets-HTML,CSS,JS
const HTML_TEMPLATE = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
const CSS = fs.readFileSync(path.join(PUBLIC_DIR, 'styles.css'), 'utf8');
const THEME_JS = fs.readFileSync(path.join(PUBLIC_DIR, 'theme.js'), 'utf8');

// Ensuring server is securely configured
function validateConfiguration() {
  if (!LAN_MODE) return;   // if LAN mode disabled then early return 
  // if LAN mode is enabled then it checks HOST is a valid IPv4 address else throws error
  if (!HOST || !net.isIPv4(HOST) || HOST.startsWith('127.') || HOST === '0.0.0.0') {
    throw new Error('LAN mode requires EDUSHIELD_HOST to be the laptop IPv4 address on the hotspot network; wildcard and loopback addresses are not allowed.');
  }
}

// it returns URL with protocol + HOST IP address + port numbers
function localUrl(protocol, port) {
  return `${protocol}://${HOST}:${port}/`;
}

// Creates common response headers for every route.
function headers(contentType, cache = false) {
  return {
    'Content-Type': contentType, // tells the browser what type of data was returned
    'Cache-Control': cache ? 'no-store' : 'public, max-age=3600', // controls browser caching
    'X-Content-Type-Options': 'nosniff', // stops the browser guessing another file type
    'Referrer-Policy': 'no-referrer', // does not send the previous page address
    'X-Frame-Options': 'DENY', // prevents this page from being opened inside a frame
    'Content-Security-Policy': "default-src 'none'; style-src 'self'; script-src 'self'; form-action 'self'; base-uri 'none'" // allows only approved local content
  };
}

// Sends a text response with the selected status and content type.
function sendText(response, statusCode, body, contentType = 'text/plain; charset=utf-8', cache = true) {
  // Sends the status code and headers before sending the body.
  response.writeHead(statusCode, headers(contentType, cache));
  // Ends the response and sends its content to the browser.
  response.end(body);
}

// Returns the text and explanation for the current connection mode.
function modeDetails(mode) {
  if (mode === 'https') {
    return {
      className: 'https',
      status: 'HTTPS · TLS 1.3',
      explanation: 'Transport encryption protects submitted information while it travels between the browser and server.'
    };
  }
  return {
    className: 'http',
    status: 'HTTP · Not encrypted',
    explanation: 'Information submitted through this connection is not encrypted in transit.'
  };
}

// Inserts server values into the main HTML template.
function renderPage(mode) {
  // Gets the text needed for HTTP or HTTPS mode.
  const details = modeDetails(mode);
  // These values replace fixed placeholders in the HTML template.
  const values = {
    __MODE_CLASS__: details.className,
    __CONNECTION_STATUS__: details.status,
    __MODE_EXPLANATION__: details.explanation,
    __HTTP_URL__: localUrl('http', HTTP_PORT),
    __HTTPS_URL__: localUrl('https', HTTPS_PORT),
  };
  // Replaces every placeholder without adding user input to the page.
  return Object.entries(values).reduce(
    (page, [token, value]) => page.split(token).join(value),
    HTML_TEMPLATE
  );
}

// Builds the page shown after a form request is received.
function resultPage(mode, oversized = false) {
  // Gets the correct explanation for the current connection.
  const details = modeDetails(mode);
  // Chooses a different title when the request is too large.
  const title = oversized ? 'Request too large' : 'Request received';
  // Creates a safe message without displaying submitted form values.
  const message = oversized
    ? `The request exceeded the ${MAX_BODY_BYTES} byte classroom limit and was discarded.`
    : mode === 'https'
      ? 'Transport encryption protected this request while it travelled between the browser and server.'
      : 'This request was sent without transport encryption and can be readable to an observer who captures the connection.';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Request Received | EduShield</title><link rel="stylesheet" href="/styles.css"></head><body class="mode-${details.className}"><div class="page-shell"><header class="site-header"><a class="wordmark" href="/" aria-label="EduShield home"><svg class="wordmark-mark" viewBox="0 0 32 36" aria-hidden="true"><path d="M16 2 28 7v9c0 8-4.8 14.3-12 18C8.8 30.3 4 24 4 16V7l12-5Z" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="m10.5 17 3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"/></svg><span>EduShield</span></a><span class="header-context">Campus access</span><button class="theme-toggle" type="button" aria-pressed="false" aria-label="Switch to dark theme"><span class="theme-icon" aria-hidden="true">◐</span><span class="theme-label">Dark mode</span></button></header><main class="main-content"><section class="result-panel" aria-labelledby="result-title"><div class="panel-intro"><p class="section-label">Connection update</p><h1 id="result-title">${title}</h1></div><div class="connection-status" role="status"><span class="status-dot" aria-hidden="true"></span><span>${details.status}</span></div><p class="result-copy">${message}</p><p class="result-copy">No account was authenticated, and no credentials were validated or saved.</p><div class="result-actions"><a href="/">Return to sign in</a></div></section></main><footer class="site-footer">EduShield · Localhost access · No account data is retained</footer></div><script src="/theme.js"></script></body></html>`;
}

// Writes only safe request information to the terminal.
function logSafe(mode, request, statusCode, byteCount) {
  // Logs route information and size only, never the request body.
  console.log(`[${mode}] ${request.method} ${request.url} -> ${statusCode} (${byteCount} bytes)`);
}

// Reads the request body without saving its submitted values.
function consumeBody(request, response, mode) {
  // Stores only the number of received bytes.
  let byteCount = 0;
  // Marks a request after it crosses the size limit.
  let tooLarge = false;
  // Prevents more than one response for the same request.
  let completed = false;

  // Sends the final response only once.
  const finish = (statusCode, body) => {
    // Ignores repeated completion events.
    if (completed) return;
    completed = true;
    // Records safe metadata before sending the response.
    logSafe(mode, request, statusCode, byteCount);
    sendText(response, statusCode, body, 'text/html; charset=utf-8', true);
  };

  // Counts incoming bytes and rejects bodies above the limit.
  request.on('data', (chunk) => {
    // Stops counting after the request is already too large.
    if (tooLarge) return;
    // Adds this packet chunk's size to the total body size.
    byteCount += chunk.length;
    if (byteCount > MAX_BODY_BYTES) {
      // Marks the request as too large and returns status 413.
      tooLarge = true;
      finish(413, resultPage(mode, true));
    }
  });
  // Sends the normal result after the whole body is received.
  request.on('end', () => {
    // Finishes normally only when the size limit was not exceeded.
    if (!tooLarge) finish(200, resultPage(mode));
  });
  // Records a client connection that ended before completion.
  request.on('aborted', () => {
    // Records a request that the client stopped before completion.
    if (!completed) logSafe(mode, request, 400, byteCount);
  });
  // Handles request stream errors without exposing details to the client.
  request.on('error', () => {
    // Handles stream errors without exposing internal details.
    if (!completed) {
      completed = true;
      logSafe(mode, request, 400, byteCount);
      sendText(response, 400, '400 Bad Request');
    }
  });
}


// Routes each request to the correct page or response.
function handleRequest(request, response, mode) {
  // Parses the URL so the path can be matched safely.
  const requestUrl = new URL(request.url, `http://${HOST}`);
  // Keeps only the path, without query parameters.
  const route = requestUrl.pathname;
  // Reuses the normal success response for static GET routes.
  const get = (body, type) => {
    // Logs the request before returning the requested resource.
    logSafe(mode, request, 200, 0);
    // CSS and JavaScript may be cached; HTML and JSON use no-store.
    sendText(response, 200, body, type, type !== 'text/css; charset=utf-8' && type !== 'application/javascript; charset=utf-8');
  };

  // Serves the main page.
  if (route === '/' && request.method === 'GET') {
    get(renderPage(mode), 'text/html; charset=utf-8');
    return;
  }
  // Serves the shared stylesheet.
  if (route === '/styles.css' && request.method === 'GET') {
    get(CSS, 'text/css; charset=utf-8');
    return;
  }
  // Serves the theme switch script.
  if (route === '/theme.js' && request.method === 'GET') {
    get(THEME_JS, 'application/javascript; charset=utf-8');
    return;
  }
  // Reports safe server health information.
  if (route === '/health' && request.method === 'GET') {
    // Creates a small health response without secrets or form data.
    const health = { status: 'ok', mode };
    // Reports the negotiated TLS version for HTTPS requests.
    if (mode === 'https' && request.socket.getProtocol) health.tlsProtocol = request.socket.getProtocol();
    get(JSON.stringify(health), 'application/json; charset=utf-8');
    return;
  }
  // Consumes the submitted form body.
  if (route === '/login' && request.method === 'POST') {
    consumeBody(request, response, mode);
    return;
  }

  // Returns 405 for known routes and 404 for unknown routes.
  const knownRoute = ['/', '/styles.css', '/theme.js', '/health', '/login'].includes(route);
  const statusCode = knownRoute ? 405 : 404;
  const message = knownRoute ? '405 Method Not Allowed' : '404 Not Found';
  logSafe(mode, request, statusCode, 0);
  sendText(response, statusCode, message);
}


// Creates either the HTTP server or the TLS-protected HTTPS server.
function createServer(mode) {
  // Converts unexpected request errors into a safe response.
  const handler = (request, response) => {
    try {
      handleRequest(request, response, mode);
    } catch (error) {
      // Logs the error for the operator, not the browser.
      console.error(`[${mode}] request handling failed: ${error.message}`);
      // Sends a generic error instead of a stack trace.
      if (!response.headersSent) sendText(response, 400, '400 Bad Request');
      else response.destroy();
    }
  };
  // HTTPS loads the certificate and allows TLS 1.3 only.
  const server = mode === 'https'
    ? https.createServer({
      // The private key proves the server owns the certificate identity.
      key: fs.readFileSync(KEY_PATH),
      // The certificate is shown to the browser during the TLS handshake.
      cert: fs.readFileSync(CERT_PATH),
      // Prevents clients from using a TLS version older than 1.3.
      minVersion: 'TLSv1.3',
      // Prevents the server from negotiating a newer or older configured version.
      maxVersion: 'TLSv1.3'
    }, handler)
    : http.createServer(handler);
  // Closes malformed client connections with a basic error response.
  server.on('clientError', (error, socket) => {
    // Keeps protocol error details out of the browser response.
    console.error(`[${mode}] client error: ${error.message}`);
    socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
  });
  return server;
}

// Starts a server and reports startup errors through a Promise.
function listen(server, port, mode) {
  return new Promise((resolve, reject) => {
    // Handles a failed listen attempt.
    const onError = (error) => {
      server.removeListener('listening', onListening);
      reject(error);
    };
    // Confirms that the server is listening.
    const onListening = () => {
      server.removeListener('error', onError);
      // Resolves when the operating system accepts the listener.
      resolve();
    };
    // Waits for either the listening or error event.
    server.once('error', onError);
    server.once('listening', onListening);
    // Binds the server to the configured host and port.
    server.listen(port, HOST);
  });
}

// Validates files, starts both servers, and handles shutdown.
async function main() {
  // Checks the LAN host before opening network listeners.
  validateConfiguration();
  // Requires the certificate files before starting HTTPS.
  for (const file of [KEY_PATH, CERT_PATH]) {
    if (!fs.existsSync(file)) {
      throw new Error(`Missing ${path.relative(__dirname, file)}. Generate certificates with: bash ./scripts/generate-cert.sh`);
    }
  }

  // Creates the HTTP and HTTPS server instances.
  const httpServer = createServer('http');
  const httpsServer = createServer('https');
  try {
    // Starts both services on their configured ports.
    await listen(httpServer, HTTP_PORT, 'http');
    await listen(httpsServer, HTTPS_PORT, 'https');
  } catch (error) {
    // Closes any listener if startup does not complete.
    httpServer.close();
    httpsServer.close();
    // Gives a clear message when a port is already occupied.
    if (error.code === 'EADDRINUSE') {
      // Explains that another process already owns the port.
      throw new Error(`Port is already in use (${error.message}). Stop the other local process and try again.`);
    }
    // Refuses to continue if TLS 1.3 is unavailable.
    if (error.code === 'ERR_SSL_NO_PROTOCOLS_AVAILABLE' || error.code === 'ERR_TLS_PROTOCOL_VERSION_CONFLICT') {
      throw new Error(`TLS 1.3 is unavailable in this Node/OpenSSL build; no TLS downgrade is permitted (${error.message}).`);
    }
    throw error;
  }

  // Prints the URLs and the classroom safety reminder.
  console.log(`EduShield is running in ${LAN_MODE ? 'LAN laboratory' : 'localhost'} mode.`);
  console.log(`HTTP:  ${localUrl('http', HTTP_PORT)}`);
  console.log(`HTTPS: ${localUrl('https', HTTPS_PORT)}`);
  console.log('Use fictional credentials only. Never enter a real password.');

  // Closes both servers when the process receives a stop signal.
  const shutdown = () => {
    console.log('\nStopping EduShield...');
    // Waits for both HTTP and HTTPS servers to close.
    let remaining = 2;
    // Exits after both listeners have closed.
    const closed = () => {
      remaining -= 1;
      if (remaining === 0) process.exit(0);
    };
    httpServer.close(closed);
    httpsServer.close(closed);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

// Starts the application and reports startup failures.
main().catch((error) => {
  console.error(`EduShield could not start: ${error.message}`);
  process.exitCode = 1;
});
