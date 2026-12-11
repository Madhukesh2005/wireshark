# Technical Explanation and Viva

## Core concepts

**Packet sniffing:** observing packets on an interface. In this lab the observation is limited to the team's own loopback traffic.

**What TLS protects:** TLS provides confidentiality and integrity for application data in transit and can authenticate the server when certificate validation succeeds. It does not secure every endpoint, application, or piece of connection metadata.

**TLS handshake:** the client and server negotiate TLS parameters, authenticate the server using its certificate, perform a key exchange, and establish shared session keys. TLS 1.3 encrypts much of the handshake after the initial negotiation.

**X.509 certificate:** a signed data structure binding an identity, such as a DNS name or IP address, to a public key. The browser evaluates the issuer chain, validity, name, and other constraints.

**Certificate trust:** encryption and identity are related but distinct. A self-signed certificate can be used to establish a locally encrypted connection, but a browser normally warns because it cannot connect that identity to a trusted certificate authority.

**AES-GCM:** an authenticated-encryption construction commonly used by TLS implementations. It provides confidentiality and integrity when used with correctly managed keys and nonces.

**Is SHA-256 the encryption algorithm?** No. SHA-256 is a hash function. TLS 1.3 negotiates a cipher suite such as AES-GCM or ChaCha20-Poly1305; the exact suite is implementation-dependent.

**Can HTTPS hide all metadata?** No. IP addresses, ports, timing, sizes, and connection patterns may remain visible. DNS and other surrounding activity may also reveal information.

**Does HTTPS stop every man-in-the-middle attack?** No. Reliable certificate validation helps authenticate the intended server, but compromised trust stores, endpoints, users accepting incorrect warnings, application flaws, or a compromised server can still create risk.

**Why 127.0.0.1?** It keeps the listeners on the local machine and limits the exercise to self-generated traffic instead of exposing a demonstration service to a network.

**Why is this not a real login system?** The server deliberately does not validate, store, persist, authenticate, or echo credentials. It only consumes a request for a transport demonstration.

**Why TLS 1.3?** It is a current TLS version with a shorter handshake and modern cryptographic design. The server explicitly requires it so an older protocol is not silently accepted.

## Viva questions

1. **What did you directly observe?** HTTP form data was readable in the controlled capture; HTTPS produced TLS traffic whose application payload was not readable in an ordinary capture. State only what your capture actually showed.
2. **Why did the HTTP page use a custom port?** Port 8080 is convenient for a local demo. Wireshark may need explicit decoding because it is not the conventional HTTP port.
3. **Why might `http.request.method == "POST"` fail?** Wireshark may not decode port 8080 as HTTP automatically; use `tcp.port == 8080`, Follow TCP Stream, or Decode As.
4. **What does the certificate prove?** When trusted and validated, it binds the server name to a public key. It does not prove that the application is safe or that data is never stored.
5. **Why is a self-signed warning expected?** The certificate is not issued by a CA in the browser trust store.
6. **What happens to submitted values?** The server consumes and discards the body, logs only byte count and safe request metadata, and does not echo the values.
7. **What does the 8 KiB limit do?** It prevents unbounded accumulation and returns 413 once the request exceeds the demonstration limit.
8. **What is the role of Wireshark?** It provides packet-level evidence for this team's own controlled traffic; it is not permission to inspect others' traffic.
9. **Does this measure performance or energy?** No. The project makes no such measurements and must not claim them.
10. **Why is HTTPS not a complete security solution?** It protects transport, while application logic, storage, endpoints, authorization, and operational practices require separate controls.
