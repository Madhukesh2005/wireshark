# EduShield

**Unsecured HTTP Communication Interception and HTTPS/TLS Protection**

EduShield is a safe, localhost-only classroom demonstration for three students. It compares a fictional form sent over unencrypted HTTP with the same kind of form sent over HTTPS using TLS 1.3. It is not an authentication system: no accounts exist, values are not validated, and no credentials are saved.

## Safety boundary

Use only the fictional values shown by the page. Never enter a real password. Capture only the team's own `127.0.0.1` traffic. The HTTP packet capture can contain the dummy form fields in readable form, so treat saved `.pcapng` files as sensitive classroom material and delete them after the exercise.

The demo shows that HTTP application data can be readable in a capture and that TLS encrypts application data in transit. It does not hide all metadata, secure a compromised endpoint, replace certificate validation, or prove production security.

## Requirements

- Node.js and npm
- OpenSSL for the default self-signed certificate
- A browser
- Wireshark
- Npcap with its loopback adapter on Windows

Check the tools:

```bash
node -v
npm -v
openssl version
```

No `npm install` is required; the project uses only Node.js built-in modules.

## Generate a local certificate

Linux/macOS:

```bash
bash ./scripts/generate-cert.sh
```

Windows PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\generate-cert.ps1
```

The certificate covers `localhost`, `127.0.0.1`, and `::1`, but it is self-signed. A browser warning is expected because the issuing authority is not in the browser's trust store. For this local test only, inspect the warning and use the browser's local exception if available; never generalize that action to real websites.

Optional trusted-local route, if `mkcert` is already installed:

```powershell
mkcert -install
mkcert -cert-file certs/localhost-cert.pem -key-file certs/localhost-key.pem localhost 127.0.0.1 ::1
```

`mkcert -install` adds a local development CA to the machine/browser trust store and may require confirmation. Use it only on your own development machine, and claim the certificate is trusted only after checking the browser certificate UI.

## Start and test

```bash
npm run check
npm start
```

Open:

- HTTP: <http://127.0.0.1:8080/>
- HTTPS: <https://127.0.0.1:8443/>

The interface includes a light/dark theme switch. It changes presentation only; form submission remains a normal HTML POST for packet-capture observation.

## Optional LAN laboratory mode

The default mode remains safer localhost-only operation. LAN mode must be explicitly enabled and must be given the main laptop's actual hotspot-network IPv4 address. It never binds to `0.0.0.0`.

The complete two-laptop topology is shown in [the EduShield LAN architecture diagram](./docs/edushield-lan-architecture.svg).

On the main Windows laptop, connect to the phone hotspot and run `ipconfig`. Use the IPv4 address of the Wi-Fi adapter connected to that hotspot. Example only:

```text
192.168.43.120
```

In the project terminal, replace the example address with the actual address:

```bash
EDUSHIELD_CERT_IP=192.168.43.120 bash ./scripts/generate-cert.sh
EDUSHIELD_LAN_LAB=1 EDUSHIELD_HOST=192.168.43.120 npm start
```

The PowerShell equivalents are:

```powershell
$env:EDUSHIELD_CERT_IP="192.168.43.120"
powershell -ExecutionPolicy Bypass -File .\scripts\generate-cert.ps1
$env:EDUSHIELD_LAN_LAB="1"
$env:EDUSHIELD_HOST="192.168.43.120"
npm start
```

The generated certificate includes the configured LAN IP as a Subject Alternative Name. Because the default certificate is self-signed, Laptop B will normally show a certificate warning. Do not ignore certificate warnings on real sites.

For WSL2, Windows 11 22H2 or later may support mirrored networking. Merge this into `%UserProfile%\.wslconfig` if appropriate:

```ini
[wsl2]
networkingMode=mirrored
```

Then run `wsl --shutdown` in PowerShell and reopen the Linux terminal. If mirrored networking is unavailable, use Windows-native Node.js for the first LAN rehearsal rather than adding WSL port forwarding complexity. Configure only narrow inbound Windows/Hyper-V firewall rules for TCP 8080 and 8443 if required, and remove temporary rules after the lab. Do not change the global firewall policy.

Laptop B can then open:

```text
http://192.168.43.120:8080/
https://192.168.43.120:8443/
```

The phone hotspot must allow communication between connected devices. A successful localhost test does not prove a separate-device LAN connection.

In another terminal, HTTP tests are:

```bash
curl -i http://127.0.0.1:8080/
curl -i http://127.0.0.1:8080/health
curl -i -X POST http://127.0.0.1:8080/login \
  -d 'username=demo_student&password=demo-only-123'
curl -i http://127.0.0.1:8080/not-found
```

For the self-signed local certificate, HTTPS command-line tests use `-k` only for this local endpoint:

```bash
curl -k -i https://127.0.0.1:8443/
curl -k -i https://127.0.0.1:8443/health
curl -k -i -X POST https://127.0.0.1:8443/login \
  -d 'username=demo_student&password=demo-only-123'
```

Stop with `Ctrl+C`.

## Wireshark procedure

For the easiest first rehearsal, run Windows-native Node, the browser, and Wireshark on the same Windows host.

1. Start the server and open Wireshark.
2. Select **Adapter for loopback traffic** supplied by Npcap.
3. Start capture before submitting either form.
4. On HTTP, open `http://127.0.0.1:8080/` and use only the fictional values `demo_student` and `demo-only-123`.
5. Apply `tcp.port == 8080`.
6. Select the connection and choose **Follow → TCP Stream**. The request body should show the fictional form values in readable text.
7. Open `https://127.0.0.1:8443/`, inspect the certificate warning/details, and submit another fictional value.
8. Apply `tcp.port == 8443`. Expect a TLS handshake and encrypted application records.
9. If Wireshark does not identify port 8443 automatically, use **Analyze → Decode As…**, map TCP port 8443 to TLS, and reapply the filter.
10. Do not expect the HTTPS password to be readable in an ordinary capture without the relevant TLS session secrets.
11. Stop the capture and save evidence only if the team has agreed how to protect/delete the file.

The filter `http.request.method == "POST"` may not match the custom port until HTTP decoding is configured. The port filter and Follow TCP Stream are the fallback.

For LAN mode, capture on Laptop A's Wi-Fi adapter connected to the phone hotspot. Laptop A is the receiving server, so it can observe its own incoming requests. Use only the team's own traffic and fictional values. This separate-device capture has not been verified from the development environment.

## Evidence and honesty

The application can be tested automatically, but Windows Npcap, browser trust, Wireshark visibility, screenshots, and presentation rehearsal require a real machine. Record only observations you actually made. Do not invent packet counts, performance measurements, energy savings, screenshots, or certificate trust.

See:

- [docs/classroom-runbook.md](docs/classroom-runbook.md)
- [docs/technical-explanation-and-viva.md](docs/technical-explanation-and-viva.md)
- [docs/report-template-and-outcome-mapping.md](docs/report-template-and-outcome-mapping.md)
- [docs/troubleshooting.md](docs/troubleshooting.md)

References: [Node HTTPS](https://nodejs.org/api/https.html), [Node TLS](https://nodejs.org/api/tls.html), [Wireshark loopback capture](https://wiki.wireshark.org/CaptureSetup/Loopback), [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446.html), [OpenSSL req](https://docs.openssl.org/master/man1/openssl-req/), and [mkcert](https://github.com/FiloSottile/mkcert).
