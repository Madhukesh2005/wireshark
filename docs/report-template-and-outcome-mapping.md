# Report Template and Outcome Mapping

## Report outline

### Title and team

**EduShield: Unsecured HTTP Communication Interception and HTTPS/TLS Protection**  
Team members: ____________________  
USNs: ____________________  
Date/environment: ____________________

### Abstract

Briefly describe the local experiment, its safety boundary, and the comparison between HTTP visibility and TLS-protected application data.

### Problem statement

Explain why sending form data without transport encryption can expose application content to a traffic observer, and why certificate trust matters in HTTPS.

### Objectives

- Build two localhost listeners.
- Compare a controlled HTTP request with a TLS 1.3 request.
- Use Wireshark ethically on self-generated traffic.
- Explain encryption, certificates, and limitations.

### Tools and environment

Record actual Node.js, OpenSSL, browser, Wireshark, Npcap, and operating-system versions. Do not invent them.

### Architecture and flow

Describe the single Node.js process, `127.0.0.1:8080`, `127.0.0.1:8443`, static UI, 8 KiB body limit, certificate files, and discard-only request handling.

### Methodology

Record exact commands, fictional values, capture interface, display filters, and steps. Distinguish planned procedure from actions actually completed.

### HTTP capture observations

Insert real screenshots and observations. Explain what Follow TCP Stream showed. Do not include real credentials.

### HTTPS/TLS capture observations

Insert real screenshots and observations. Explain the TLS handshake, encrypted records, certificate UI, and whether the certificate was trusted.

### Security analysis

Discuss confidentiality, integrity, certificate identity, metadata, endpoint limitations, and the safety boundary.

### Limitations

State that this is not authentication, that the capture is local-only, that no performance/energy study was performed, and that ordinary captures do not include session secrets.

### Conclusion

Summarize only the results actually observed.

### Evidence placeholders

- [ ] HTTP page screenshot
- [ ] HTTP Follow TCP Stream screenshot
- [ ] HTTPS page screenshot
- [ ] HTTPS TLS packet screenshot
- [ ] Browser certificate screenshot
- [ ] Environment/version record

## Outcome mapping

**PO3 — Design/development of solutions:** EduShield designs and implements a dual-mode local demonstration comparing unsafe cleartext transport with TLS-protected transport.

**PO5 — Modern tool usage:** The work uses Node.js, OpenSSL or mkcert, a browser, Wireshark, and Npcap for controlled packet analysis.

**PO7 — Environment and sustainability:** Use the exact official course wording if supplied. This project did not measure energy use, efficiency, or environmental improvement; it should discuss efficient secure infrastructure only if that matches the official outcome, without inventing evidence.

**PO8 — Ethics:** Testing is limited to self-generated localhost traffic, fictional credentials, and no collection of real credentials or unrelated traffic.

**PSO2:** Insert the exact official PSO2 wording supplied by the course. The project can be connected to networking, security, and cryptography concepts, but must not invent institutional wording.

**SDG 4 — Quality education:** Secure handling of educational and student information supports a safer learning environment.

**SDG 9 — Industry, innovation and infrastructure:** Secure transport contributes to resilient digital infrastructure; this small demo does not establish real-world resilience by itself.

## References

- https://nodejs.org/api/https.html
- https://nodejs.org/api/tls.html
- https://wiki.wireshark.org/CaptureSetup/Loopback
- https://www.rfc-editor.org/rfc/rfc8446.html
- https://docs.openssl.org/master/man1/openssl-req/
- https://github.com/FiloSottile/mkcert
