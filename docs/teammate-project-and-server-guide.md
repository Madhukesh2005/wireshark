# EduShield: Teammate Project and `server.js` Guide

## 1. Project in one sentence

EduShield is a controlled classroom demonstration that sends the same fictional login form through ordinary HTTP and HTTPS with TLS 1.3, then uses Wireshark to compare what an observer can read from each connection.

This is **not** a real authentication system. It has no users, database, password validation, account creation, or credential storage.

## 2. What the project proves

The project demonstrates one security difference:

```text
HTTP  : application data travels without transport encryption
HTTPS : application data travels inside an encrypted TLS connection
```

In the HTTP capture, Wireshark can reconstruct the fictional form body:

```text
username=demo_student&password=demo-only-123
```

In the HTTPS capture, Wireshark normally shows the TLS handshake and encrypted application records, not the readable form body.

The result does not mean that HTTPS hides everything. IP addresses, ports, packet sizes, timing, and connection patterns can still be visible. HTTPS also cannot repair an insecure application, a compromised endpoint, or an incorrectly trusted certificate.

## 3. Complete architecture

```text
Laptop B                              Phone hotspot / LAN
Browser                               192.168.137.0/24
  │                                           │
  │ HTTP :8080 or HTTPS :8443                │
  └──────────────────────────────────────────┘
                                              │
Laptop A                                     │
Server + Wireshark                           │
192.168.137.1                                │
  ├─ Node.js HTTP server   :8080             │
  ├─ Node.js HTTPS server  :8443             │
  └─ Wireshark on the hotspot Wi-Fi adapter │
```

Laptop A is both the receiving server and the observer. Laptop B is the browser client. The phone hotspot supplies local connectivity; internet access is not required.

The actual IP address may change. Always run `ipconfig` on Laptop A and use the IPv4 address belonging to the adapter shared with Laptop B.

## 4. What happens during a request

### HTTP request

```text
1. Laptop B opens http://<Laptop-A-IP>:8080/
2. Laptop B creates a TCP connection to port 8080.
3. Node's HTTP server receives the request.
4. GET / returns the rendered HTML page.
5. The browser submits POST /login.
6. The body is divided into TCP data segments if necessary.
7. Wireshark captures the segments on Laptop A.
8. Follow TCP Stream reassembles the HTTP request.
9. The fictional username and password are readable.
10. Node counts and discards the body, then returns a result page.
```

### HTTPS request

```text
1. Laptop B opens https://<Laptop-A-IP>:8443/
2. TCP connects to port 8443.
3. Browser and server perform a TLS 1.3 handshake.
4. The server presents its certificate.
5. TLS establishes shared session keys.
6. The browser sends the HTTP request inside encrypted TLS records.
7. Wireshark captures the packets but cannot normally read the form body.
8. Node's HTTPS layer decrypts the request before passing it to the same route handler.
9. The route handler counts and discards the body.
10. The server returns the result page through the encrypted connection.
```

## 5. Project files

- [`server.js`](../server.js) — all server, routing, request, HTTP, HTTPS, and shutdown logic.
- [`public/index.html`](../public/index.html) — the form shown in the browser.
- [`public/styles.css`](../public/styles.css) — visual styling only.
- [`public/theme.js`](../public/theme.js) — light/dark theme behavior only.
- `certs/localhost-cert.pem` — self-signed public certificate used by HTTPS.
- `certs/localhost-key.pem` — private key used by HTTPS.
- [`scripts/generate-cert.ps1`](../scripts/generate-cert.ps1) — Windows certificate-generation helper.
- [`scripts/generate-cert.sh`](../scripts/generate-cert.sh) — Bash/WSL certificate-generation helper.
- [`package.json`](../package.json) — start and syntax-check commands.
- [`docs/edushield-lan-architecture.svg`](./edushield-lan-architecture.svg) — visual network diagram.

No third-party npm package is required. The server uses Node.js built-in modules.

## 6. Important browser detail

The form in `index.html` is:

```html
<form method="post" action="/login">
```

The `password` input only masks characters on the screen. It does not encrypt network traffic. The URL scheme determines transport protection:

```text
http://  → no TLS encryption
https:// → TLS encryption
```

## 7. `server.js` line-by-line explanation

The line numbers below refer to the current commented [`server.js`](../server.js).

### Lines 1–22: strict mode, modules, configuration, and assets

| Lines | Explanation |
|---|---|
| 1 | Enables JavaScript strict mode. It catches some unsafe coding mistakes. |
| 3 | Loads Node's built-in HTTP server module. |
| 4 | Loads Node's built-in HTTPS/TLS server module. |
| 5 | Loads file-system functions so HTML, CSS, JavaScript, and certificates can be read. |
| 6 | Loads path utilities that create correct file paths on Windows and Linux. |
| 7 | Loads network utilities, used here to validate IPv4 addresses. |
| 9 | Enables LAN mode only when the environment variable is exactly `1`. |
| 10 | Uses the configured LAN IP in LAN mode; otherwise safely uses loopback `127.0.0.1`. |
| 11 | Defines the HTTP port as `8080`. |
| 12 | Defines the HTTPS port as `8443`. |
| 13 | Limits an incoming request body to 8 KiB. |
| 14 | Builds the absolute path to the `public` folder. |
| 15 | Builds the absolute path to the certificate folder. |
| 16 | Builds the certificate file path. |
| 17 | Builds the private-key file path. |
| 20 | Reads the HTML template once when the application starts. |
| 21 | Reads the CSS once into memory for later responses. |
| 22 | Reads the theme JavaScript once into memory for later responses. |

Reading these files at startup avoids opening them again for every browser request. These assets are not submitted credentials.

### Lines 24–35: configuration validation and URL creation

| Lines | Explanation |
|---|---|
| 25 | Declares `validateConfiguration`, which checks LAN settings. |
| 26 | Returns immediately when LAN mode is disabled. Localhost mode needs no LAN IP. |
| 28 | Checks that the host exists, is IPv4, is not loopback, and is not the wildcard address. |
| 29 | Throws a clear error if the LAN configuration is unsafe or incomplete. |
| 30–31 | Ends the validation function. |
| 34 | Declares `localUrl`, which creates a browser URL. |
| 35 | Combines protocol, host, port, and `/` into a complete URL. |

The wildcard `0.0.0.0` is rejected intentionally. The classroom server should bind only to the selected local address, not every network interface.

### Lines 38–56: response headers and response helper

| Lines | Explanation |
|---|---|
| 39 | Declares the common-header helper. |
| 40 | Starts the object containing response headers. |
| 41 | Tells the browser whether the response is HTML, CSS, JavaScript, or JSON. |
| 42 | Uses `no-store` for sensitive/dynamic responses, otherwise permits one-hour caching. |
| 43 | Prevents MIME-type guessing by the browser. |
| 44 | Prevents the browser from sending a referrer URL. |
| 45 | Prevents the page from being embedded in a frame. |
| 46 | Restricts where page resources and form submissions may come from. |
| 47–48 | Completes the headers object and function. |
| 51 | Declares `sendText`, which centralizes response sending. |
| 53 | Sends the status code and headers before the body. |
| 55 | Ends the response and sends the body to the browser. |
| 56 | Ends the helper. |

These headers do not create HTTPS. TLS is created by `https.createServer` later. The headers are application-level browser controls.

### Lines 58–72: mode information

| Lines | Explanation |
|---|---|
| 59 | Declares `modeDetails`. |
| 60 | Tests whether the current server is the HTTPS server. |
| 61–65 | Returns HTTPS styling, status text, and an explanation of TLS protection. |
| 67–71 | Returns HTTP styling, status text, and an explanation that the connection is not encrypted. |
| 72 | Ends the function. |

Both servers use the same application logic; this function changes only the displayed explanation and page styling.

### Lines 74–91: rendering the main page

| Lines | Explanation |
|---|---|
| 75 | Declares `renderPage`, which creates the HTML shown at `/`. |
| 77 | Gets the correct HTTP or HTTPS details. |
| 79–85 | Creates replacement values for mode text and the two connection links. |
| 80 | Sets the page CSS class. |
| 81 | Sets the visible connection status. |
| 82 | Sets the explanatory message. |
| 83 | Creates the HTTP link using the configured host and port. |
| 84 | Creates the HTTPS link using the configured host and port. |
| 87–90 | Replaces each placeholder in `index.html` with its corresponding value. |
| 91 | Ends the function. |

Only fixed server-generated values are inserted. User-submitted form values are not inserted into this page.

### Lines 93–106: result page

| Lines | Explanation |
|---|---|
| 94 | Declares `resultPage`; `oversized` defaults to false. |
| 96 | Gets the current connection details. |
| 98 | Selects either “Request received” or “Request too large”. |
| 100–104 | Selects a safe explanatory message for an oversized, HTTPS, or HTTP request. |
| 105 | Builds and returns a complete result HTML page. It includes the mode, message, stylesheet, theme script, and a return link. |
| 106 | Ends the function. |

The result page intentionally does not display submitted username or password values.

### Lines 108–112: safe logging

| Lines | Explanation |
|---|---|
| 109 | Declares `logSafe`. |
| 111 | Logs only mode, method, URL, status, and byte count. It never logs the body. |
| 112 | Ends the function. |

This is important because logging request bodies could create an unnecessary second copy of the demo password.

### Lines 114–164: streaming and body-size control

| Lines | Explanation |
|---|---|
| 115 | Declares `consumeBody`, which handles `POST /login`. |
| 117 | Starts a counter containing only the number of received bytes. |
| 119 | Tracks whether the size limit has been crossed. |
| 121 | Prevents multiple events from sending multiple responses. |
| 124 | Declares `finish`, the one common completion path. |
| 126 | Ignores a repeated completion attempt. |
| 127 | Marks the request as completed. |
| 129 | Logs safe metadata only. |
| 130 | Sends the HTML result or error response. |
| 134 | Registers a callback for incoming request chunks. |
| 136 | Stops processing after the body is already too large. |
| 138 | Adds the current chunk's byte length to the counter. |
| 139 | Checks the 8 KiB limit. |
| 141 | Marks the request as oversized. |
| 142 | Sends HTTP status `413`, meaning the request entity is too large. |
| 144 | Ends the `data` callback. |
| 146 | Registers a callback for the end of the request stream. |
| 148 | Sends a normal `200` response only when the body stayed within the limit. |
| 149 | Ends the `end` callback. |
| 151 | Registers a callback for a client that aborts early. |
| 153 | Logs a safe `400` event if the request was incomplete. |
| 154 | Ends the `aborted` callback. |
| 156 | Registers a callback for request-stream errors. |
| 158–162 | Avoids duplicate handling, logs safe metadata, and sends a generic `400 Bad Request`. |
| 163–164 | Ends the error callback and body-consumer function. |

The request body is a stream. The code counts each chunk but never parses or stores the username/password. TCP packet boundaries and Node stream-chunk boundaries are not guaranteed to match, which is why the code waits for `end`.

### Lines 166–216: routing

| Lines | Explanation |
|---|---|
| 167 | Declares `handleRequest`, the common router for HTTP and HTTPS. |
| 169 | Parses the request URL using a harmless base URL. |
| 171 | Keeps only the pathname, so query strings do not affect route matching. |
| 173 | Declares a small helper for successful GET responses. |
| 175 | Logs safe metadata for the GET request. |
| 177 | Sends the resource and enables normal caching only for CSS and JavaScript. |
| 181–184 | Handles `GET /` by rendering and returning the main page. |
| 186–189 | Handles `GET /styles.css` by returning the cached stylesheet. |
| 191–194 | Handles `GET /theme.js` by returning the cached theme script. |
| 196–203 | Handles `GET /health`; it returns `{status: "ok", mode}` and reports the TLS protocol for HTTPS when available. |
| 205–208 | Handles `POST /login` by passing the request stream to `consumeBody`. |
| 211 | Defines the list of known routes. |
| 212 | Selects `405` for a known route used with the wrong method, otherwise `404`. |
| 213 | Selects the matching plain-text message. |
| 214–215 | Logs and sends the error response. |
| 216 | Ends the router. |

The server does not use a framework or database. Routing is intentionally visible for teaching.

### Lines 218–252: creating HTTP and HTTPS servers

| Lines | Explanation |
|---|---|
| 219 | Declares `createServer`. |
| 221 | Creates the callback used by Node for each request. |
| 222–224 | Calls the router inside a `try` block. |
| 226 | Logs unexpected internal errors to the server operator. |
| 228 | Sends a generic `400` if headers were not sent yet. |
| 229 | Destroys the response if it is too late to send a safe response. |
| 233 | Chooses HTTPS or HTTP based on `mode`. |
| 234 | Creates an HTTPS server when the mode is HTTPS. |
| 236 | Loads the private key for the TLS identity. |
| 238 | Loads the certificate presented during the TLS handshake. |
| 240 | Refuses TLS versions older than 1.3. |
| 242 | Refuses negotiation outside TLS 1.3. |
| 243 | Finishes HTTPS server creation with the common request handler. |
| 244 | Otherwise creates a normal HTTP server with the same handler. |
| 246 | Handles malformed client protocol data. |
| 248–249 | Logs the protocol error and closes the socket with a basic `400` response. |
| 251 | Returns the newly created server. |
| 252 | Ends the function. |

The important comparison is that the route handler is shared, but the transport layer differs:

```text
http.createServer(handler)       → readable HTTP transport
https.createServer(tlsOptions, handler) → TLS-protected transport
```

### Lines 254–274: listening on a port

| Lines | Explanation |
|---|---|
| 255 | Declares `listen`, which converts server events into a Promise. |
| 256 | Creates the Promise. |
| 258–261 | Removes the unused listening handler and rejects when startup fails. |
| 263–267 | Removes the error handler and resolves when the server starts listening. |
| 269–270 | Registers one-time listeners for either success or failure. |
| 272 | Binds the server to the selected `HOST` and supplied port. |
| 273–274 | Completes the Promise and function. |

Using a Promise allows `main` to start HTTP, then HTTPS, in a clear `await` sequence.

### Lines 276–331: startup and shutdown

| Lines | Explanation |
|---|---|
| 277 | Declares the asynchronous main startup function. |
| 279 | Validates the LAN configuration before opening sockets. |
| 281–285 | Checks that the certificate and key files exist; otherwise startup stops with an instruction. |
| 288–289 | Creates the HTTP and HTTPS server objects. |
| 292–293 | Starts port 8080 and then port 8443. |
| 295–297 | Closes any listener if startup fails part-way through. |
| 299–302 | Converts a port-conflict error into an understandable message. |
| 304–305 | Reports that TLS 1.3 is unavailable instead of silently downgrading. |
| 307 | Re-throws other startup errors. |
| 311–314 | Prints the running mode, both URLs, and the fictional-credentials safety reminder. |
| 317 | Declares the shutdown callback. |
| 318 | Tells the operator that shutdown has started. |
| 320 | Tracks the two server listeners. |
| 322–325 | Decrements the count and exits after both listeners close. |
| 326–327 | Closes the HTTP and HTTPS listeners. |
| 329–330 | Runs shutdown once for `Ctrl+C` (`SIGINT`) or a termination signal (`SIGTERM`). |
| 331 | Ends `main`. |

### Lines 333–337: application entry point

| Lines | Explanation |
|---|---|
| 334 | Calls `main` and handles a rejected startup Promise. |
| 335 | Prints the startup error without exposing a stack trace to a browser. |
| 336 | Sets a failure exit code for the operating system. |
| 337 | Ends the application. |

## 8. Why the same handler can serve HTTP and HTTPS

Node's HTTPS server performs TLS work below the application layer. After TLS decrypts an HTTPS request, Node exposes it to the handler in the same request/response format used by HTTP.

Therefore:

```text
HTTP client  → HTTP parser  → handleRequest()
HTTPS client → TLS decryptor → HTTP parser → handleRequest()
```

The application does not need separate `/login-http` and `/login-https` routes. The `mode` value is used only for the page explanation and safe log label.

## 9. Certificate explanation

The certificate contains the server identity and public key. The private key remains on Laptop A. During HTTPS setup:

1. Laptop A presents the certificate.
2. Laptop B checks the certificate identity and trust.
3. The TLS implementation performs key exchange.
4. Both sides derive session keys.
5. Application data is carried in encrypted TLS records.

The classroom certificate is self-signed, so Laptop B may show a warning. A warning does not mean that the traffic is plain HTTP; it means normal certificate trust has not been established. Never ignore certificate warnings on real sites.

## 10. Presentation demonstration script

### Before starting

1. Connect both laptops to the same hotspot.
2. Run `ipconfig` on Laptop A.
3. Use Laptop A's current hotspot IPv4 address.
4. Run `ipconfig` on Laptop B and confirm it is on the same subnet.
5. Test Laptop A from Laptop B with `Test-NetConnection`.
6. Generate a certificate containing Laptop A's current IP.
7. Start LAN mode on Laptop A.

Example:

```powershell
cd C:\Users\kingm\edu-shield-winlab
$env:EDUSHIELD_CERT_IP="192.168.137.1"
powershell -ExecutionPolicy Bypass -File .\scripts\generate-cert.ps1
$env:EDUSHIELD_LAN_LAB="1"
$env:EDUSHIELD_HOST="192.168.137.1"
npm start
```

### HTTP evidence

On Laptop B:

```text
http://192.168.137.1:8080/
```

On Laptop A, capture on the hotspot Wi-Fi adapter and filter:

```text
tcp.port == 8080
```

Submit fictional values, then use **Follow → TCP Stream**. Show that the fictional form fields are readable.

### HTTPS evidence

On Laptop B:

```text
https://192.168.137.1:8443/
```

On Laptop A, filter:

```text
tcp.port == 8443
```

Show the TLS handshake and encrypted application records. Do not claim that all metadata disappears; explain specifically that the form body is protected from ordinary packet inspection.

## 11. What each teammate should say

### Server operator

“Node.js starts two listeners on the same host. Port 8080 uses ordinary HTTP. Port 8443 loads a certificate and private key and allows TLS 1.3 only. Both listeners use the same route handler.”

### Browser operator

“The form is intentionally the same in both tests. The password field only masks the display. The URL scheme determines whether transport encryption is used. I am entering fictional values only.”

### Wireshark operator

“I am capturing only our own lab traffic on Laptop A’s hotspot adapter. With port 8080, Follow TCP Stream reconstructs readable HTTP form data. With port 8443, the capture contains TLS records and the application body is not readable normally.”

## 12. Common viva questions

**Why use two ports?**  
To make the two transport modes easy to start, filter, and compare on the same machine.

**Why is the password visible in the HTTP capture even though the input type is password?**  
`type="password"` masks the browser display only. It does not encrypt the request.

**Why can Wireshark reassemble split packets?**  
TCP provides an ordered byte stream. Wireshark can reconstruct the stream even when one HTTP request is divided across several network packets.

**Does Node store the password?**  
No. The code counts `chunk.length` and discards the actual chunk content.

**What does TLS 1.3 protect?**  
It provides confidentiality and integrity for application data in transit and can authenticate the server when the certificate is correctly trusted and validated.

**Can Wireshark see anything in HTTPS?**  
Yes. It can see connection metadata such as addresses, ports, timing, sizes, and TLS records. It normally cannot read the encrypted form body.

**Why is the certificate warning expected?**  
The certificate is self-signed and is not linked to a trusted public certificate authority in the browser.

**What does the 8 KiB limit do?**  
It prevents the demo from accepting an unbounded request body. A larger body receives status `413`.

**Why is there no database?**  
The purpose is to demonstrate transport security, not authentication or persistence. A database would add unrelated complexity and create unnecessary credential-handling risk.

**What are the limitations?**  
This is a local educational experiment. It does not measure production performance, guarantee endpoint security, hide metadata, or replace proper authentication, authorization, certificate management, logging controls, and secure deployment practices.

## 13. Safe conclusion

The correct conclusion is:

> In this controlled experiment, the same fictional form was sent through two different transports. The HTTP capture allowed the form body to be reconstructed as readable text. The HTTPS capture showed TLS 1.3 traffic, while the form body remained encrypted in an ordinary Wireshark capture. This demonstrates why transport encryption is important for protecting data in transit.

Do not claim that the experiment proves all security problems are solved. It demonstrates one focused property: confidentiality of application data while it travels between the browser and server.
